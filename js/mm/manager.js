/* ------------------------------------------------------------------
   Main Marks — the sales manager view (manager.html).

   THE SPECIFICATION is section 7c of the Moray App Brief, agreed with
   Muhanad over six rounds of a phone mock (2026-10-05 and 06). In short:

   - THE FIRST LOOK IS ONE HEADLINE, WHAT IT COMPARES TO, AND THE NAMES
     THAT NEED HIM. A number alone leads to no action.
   - HOME HAS TWO MODES. One day is about the TEAM ("is my team working,
     who needs me now"). A week or more is about the COMPANIES ("which do
     I call, visit or leave, and is it turning into sales").
   - THE HEADLINE IS SPECIAL REQUESTS, never "offers sent": count offers
     and the team sends broadcasts to nobody. Broadcasts sit beside it.
   - HOME STAYS SHORT: the gauge, four tiles, two short lists. Every tile
     opens its list in a sheet, with a download.
   - THE PAGE NEVER PRESCRIBES. It shows the situation; deciding what to
     do about a company is the manager's job.
   - HIS TEAM ONLY. Nothing here can show another team's activity with a
     company, because the book holds no other team's rows.
   - A CANCELLED RESERVATION IS KEPT: struck through, with its date and
     reason, and counted apart.

   THE FIGURES. On the real app (build 135) they are the store's: the rows
   the database hands this manager, which are his own team's and nothing
   else (js/manager-book.js, buildStore). Nothing is invented: a team that
   has done nothing yet has a page of zeros. In a browser switched to the
   demo they are the DEMO BOOK: real people, companies, units and prices,
   invented activity; then every screen says "demo figures" and every
   download says DEMO. `B.demo` tells the two apart.

   STATES, the working rule: asked in the last 2 weeks = active, in the
   last 4 = gone quiet, earlier = inactive. "Inactive after a month" is
   Muhanad's; the 2-week early warning is ours and is not confirmed.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var MM = window.MM, t = MM.t, AR = MM.isArabic;
  /* BUILD 220, THE ADMIN'S ANALYSIS IS THIS SCRIPT (Muhanad, 2026-11-29: "would it be exactly how it is in the manager
     view that we already did"). Until now js/admin-analysis.js was a second, thinner telling of the same figures, and its
     rule for active, gone quiet and inactive had drifted from this one. admin.html loads this script with data-view="admin":
     nothing starts by itself; js/admin-analysis.js hands it the book (every team, one director's teams, or one team) and
     the admin page's own sheet, toast and drawing, and gets the cards, the lists, the sheets and the reports back.
     What is different for the admin is only this: no target is shown (his word of 2026-11-28), an entry opens to her own
     correction, and the words do not say "your team". */
  var ADM = document.documentElement.getAttribute('data-view') === 'admin';
  var ADMIN_WORDS = !ADM ? null : {
    'Has not sent your team a request yet.': 'Has not sent a request yet.',
    'Has sent your team requests, and has not brought a client to a meeting.': 'Has sent requests, and has not brought a client to a meeting.',
    'Your team worked with {x} companies': 'Worked with {x} companies',
    'Your companies, ranked': 'Companies, ranked', 'Your sales agents': 'Sales agents', 'Your team': 'Sales agents',
    'History with your team': 'Companies', 'no request to your team yet': 'no request yet',
    'How far each of your {n} companies has ever got with your team.': 'How far each of the {n} companies has ever got.',
    'How it moved with your team': 'How it moved',
    'Asked your team for an offer in the last two weeks.': 'Asked for an offer in the last two weeks.', 'No request to your team for a month.': 'No request for a month.', 'Has not asked your team for an offer yet.': 'Has not asked for an offer yet.',
    'Requests to your team · 12 weeks': 'Requests · 12 weeks', 'Requests to your team': 'Requests', 'Who in your team': 'Sales agents', 'Who in your team, so far': 'Sales agents, so far',
    'Latest with your team': 'Latest', 'No activity with your team in these dates.': 'No activity in these dates.',
    'Your team worked with {a} of {b} companies in these dates, and {c} of them brought a meeting.': 'The sales agents worked with {a} of {b} companies in these dates, and {c} of them brought a meeting.',
    'A company is active when it asked your team for an offer in the last two weeks, gone quiet after two weeks of silence, and inactive after a month.': 'A company is active when it asked for an offer in the last two weeks, gone quiet after two weeks of silence, and inactive after a month.',
    'The ladder is how far each company has ever got with your team: asked, brought a meeting, reserved, signed. A company stands on the highest step it has reached. This page compares the day before these dates with today, and counts each company once.': 'The ladder is how far each company has ever got: asked, brought a meeting, reserved, signed. A company stands on the highest step it has reached. This page compares the day before these dates with today, and counts each company once.',
    'A new company is one that sent your team its first request in these dates. It counts once, for the sales agent who answered that request, whether the name was on the list or that agent added it. A visit made by two counts for each of them.': 'A new company is one that sent its first request in these dates. It counts once, for the sales agent who answered that request, whether the name was on the list or that agent added it. A visit made by two counts for each of them.',
    '{state} with your team · {ago}': '{state} · {ago}', 'Requests to your team, week by week': 'Requests, week by week', 'Who in your team, and what it asks for': 'Sales agents, and the unit types sent to it', 'Asks for': 'Unit types sent to it',
    'Since the first entry, your team only.': 'Since the first entry.', '{x} asked your team for the first time in these dates.': '{x} asked for the first time in these dates.', 'The first request to your team falls in these dates.': 'The first request falls in these dates.', '{x} asked your team in these dates.': '{x} asked in these dates.',
    'Worked with your team before': 'Worked with this team before', 'With your team until {date}': 'With this team until {date}', 'Before your team': 'Before this team', 'While in your team': 'While in this team',
    'Asked before your team, {date}': 'Asked before this team, {date}', 'This was done while {name} was in your team. Only the admin can correct it now.': 'This was done while {name} was in this team.',
    '{n} sent by you': '{n} sent by a manager', 'Whole team': 'Full analysis', 'Team Pulse': 'Admin'
  };
  /* the keys, for the Arabic check: t('Has not sent a request yet.') t('Has sent requests, and has not brought a client to a meeting.') t('Worked with {x} companies') t('Companies, ranked') t('Sales agents') t('Sales agents') t('Companies') t('no request yet') t('How far each of the {n} companies has ever got.') t('How it moved') t('Asked for an offer in the last two weeks.') t('No request for a month.') t('Has not asked for an offer yet.') t('Requests · 12 weeks') t('Requests') t('Sales agents') t('Sales agents, so far') t('Latest') t('No activity in these dates.') t('The sales agents worked with {a} of {b} companies in these dates, and {c} of them brought a meeting.') t('A company is active when it asked for an offer in the last two weeks, gone quiet after two weeks of silence, and inactive after a month.') t('The ladder is how far each company has ever got: asked, brought a meeting, reserved, signed. A company stands on the highest step it has reached. This page compares the day before these dates with today, and counts each company once.') t('A new company is one that sent its first request in these dates. It counts once, for the sales agent who answered that request, whether the name was on the list or that agent added it. A visit made by two counts for each of them.') t('Requests, week by week') t('Sales agents, and the unit types sent to it') t('Unit types sent to it') t('Since the first entry.') t('{x} asked for the first time in these dates.') t('The first request falls in these dates.') t('{x} asked in these dates.') t('{n} sent by a manager') t('Full analysis') t('Admin') */
  if (ADM) t = function (k, o) {
    return MM.t(ADMIN_WORDS[k] === undefined ? k : ADMIN_WORDS[k], o);
  };
  /* TWO PAGES, ONE SCRIPT (build 121). manager.html is the sales manager's Team Pulse. my.html is a
     salesperson's "My activity": the same book, the same rules and the same pieces, narrowed to that one
     person's rows. One script on purpose: a salesperson's figures and the manager's figures for that
     salesperson are worked out by the same lines, so the two pages cannot disagree. `MY` is true on
     my.html; `ME` (set in start) is the salesperson's place in the team. */
  var MY = document.documentElement.getAttribute('data-view') === 'my';
  /* build 171: the sales agent's "My activity" says nothing about a demo when CONFIG.demoMarks is false
     (Muhanad: "finalize the sales view, remove anything that says this is a demo"). The manager view keeps
     its "demo figures", and so do the printed reports, which only the manager view makes. */
  function sayDemo(B) { return !!B.demo && !(MY && CONFIG.demoMarks === false); }
  /* ---- THE PULSE (build 132) -----------------------------------------------------------------
     Muhanad, 2026-10-09, "Look 1" of the mock he tapped: when a sales agent taps the heartbeat to see
     his activity, the manager start page's dial sweeps in and the orange heartbeat draws through it,
     alone on the screen, and then My activity comes up exactly as it was. His reason for this look
     and not a dial ON the page: a sales agent's first look stays his own total sales; active, gone
     quiet and inactive are the manager's to work with.

     The drawing is in my.html and is on the glass from the first frame; css/manager.css moves it.
     This decides WHEN, by the rules js/markbuild.js was measured into (build 130), and measured again
     here (Main Marks Store\tests\measure-pulse.js, a processor slowed six times):
       - IT STARTS WHEN THE SCREEN CAN KEEP UP (steady): the page loaded and three frames in a row
         on time, never held longer than CAP. Until then the empty dial stands still.
       - NOTHING ELSE WORKS WHILE THE LINES ARE BEING DRAWN. His figures and the price file arrive
         when the line gives them, and reading them is real work: measured, it landed in the middle
         of the sweep and held a frame for a third of a second. So this page offers what a product
         page's logo build offers (MM.entry: hold, calm, after), and js/inventory.js, js/auth.js and
         js/manager-book.js use it without knowing which animation it is:
           calm(fn)   now, unless the lines are moving; then the moment they have come to rest
           after(fn)  once the dial has gone (is he still signed in, an offer waiting on the phone)
       - THE PAGE IS BUILT AT REST, UNDER THE DIAL, AND THE DIAL LIFTS WHEN THE SCREEN CAN KEEP UP
         AGAIN (build, below).
       - IF HIS FIGURES ARE NOT HERE YET the heartbeat keeps beating until they are (.wait): on a
         slow line the wait is the pulse, not an empty screen.
     Not for Profile, not for the plus, not for a person who asked for less motion: then `then` runs
     what it is given at once and all of this is no more than a function call.
     It stands before the sign-in check on purpose: that check asks the store whether he is still
     switched on, and it must find `after` here to wait behind. */
  var pulse = (function () {
    /* build 143: Team Pulse has the drawing too, for the way in from the sales app (manager.html, which
       hides it for every other way in; hidden, it is no more than a function call here) */
    var el = document.getElementById('pulseIn');
    var MIN = 1380, CAP = 1200;
    /* a person who asked for less motion has no pulse (the stylesheet removes the dial as well). Asked of
       the setting itself, not of the dial: on Profile the dial is hidden and the pulse must still be
       there for the tap on the heartbeat. */
    var can = !!el && !!window.requestAnimationFrame && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var on = can && !el.hidden, began = 0, due = null, timer = 0, replay = false, waiting = false, lifting = false;
    var rest = [], gone = [];
    var api;
    function each(list) { list.forEach(function (fn) { try { fn(); } catch (e) { /* one must not stop the next */ } }); }
    function moving() { return on && !!began && Date.now() - began < MIN; }
    function begin() {
      if (!on || began) return;
      began = Date.now();
      el.classList.add('play');
      /* the heartbeat on the bar draws itself again with it */
      var b = document.querySelector('#tab [data-t="my"]');
      if (b) { if (b.classList.contains('beat')) { b.classList.remove('beat'); void b.offsetWidth; } b.classList.add('beat'); }
      timer = setTimeout(rested, MIN);
    }
    /* the lines have been drawn. What waited for that (calm) runs now; it is usually his figures, and
       reading them ends in `then`, which goes on to build the page. */
    function rested() {
      if (!on) return;
      var list = rest;
      rest = [];
      each(list);
      /* build 133: asked again whether or not `then` has spoken. It used to ask only when nothing was due,
         and so a `then` that came WHILE the lines were being drawn was never acted on if anything at all
         had waited for them: the store not answering (it fails at once, and the price file waits here) and
         the tap from Profile (due from the first moment) both left the dial standing for good. If what
         waited has just called `then` itself, the page is already being built and `on` is down. */
      if (list.length) setTimeout(function () { if (on && !waiting) ripe(); }, 0);
      else ripe();
    }
    function ripe() {
      if (!on) return;
      if (!due) { waiting = true; el.classList.add('wait'); return; }      /* his figures are not here yet: it keeps beating */
      if (!waiting) { build(); return; }
      /* they came while the heartbeat was drawing itself again: build when the line is whole (the end of
         a beat, 1.3 s at most), so the page's work never freezes a half-drawn line */
      waiting = false;
      var beat = el.querySelector('.g-beat'), done = false;
      var whole = function () {
        if (done) return;
        done = true;
        beat.removeEventListener('animationiteration', whole);
        if (!on) return;
        el.classList.add('rest');
        build();
      };
      beat.addEventListener('animationiteration', whole);
      setTimeout(whole, 1400);
    }
    /* BUILD THE PAGE NOW, STILL, UNDER THE DIAL; THEN LIFT WHEN THE SCREEN CAN KEEP UP AGAIN. Measured:
       building My activity holds the page for well over a second on the slowed processor, and its first
       drawing for a few frames more. Lifting on the heels of that made every frame of the lift late. So
       draw() builds the page without its rise while `building` is up and leaves the rise in `enter`; the
       dial lifts, and the cards rise under it, only once two frames in a row have come on time (half a
       second at most). */
    function build() {
      var fn = due;
      due = null; on = false; replay = false; lifting = true;
      api.building = true;
      try { fn(); } finally {
        api.building = false;
        steady(function () {
          var enter = api.enter;
          api.enter = null;
          if (enter) enter();
          el.classList.add('leave');
          setTimeout(function () {
            el.hidden = true; el.className = 'pulse-in';
            lifting = false;
            var list = gone;
            gone = [];
            each(list);
          }, 460);
        }, 500, 2);
      }
    }
    /* `go` once the page has loaded and `need` frames in a row have come on time (under 40 ms, which
       also passes a phone in low-power mode); past `cap` one frame on time is enough, and half a second
       after that it goes anyway. The rule of whenSteady in js/markbuild.js, which this page does not load. */
    function steady(go, cap, need) {
      var t0 = Date.now(), last = 0, good = 0, went = false;
      var start = function () { if (!went) { went = true; go(); } };
      var frame = function (ts) {
        if (went) return;
        var gap = last ? ts - last : 0, waited = Date.now() - t0;
        last = ts;
        good = (gap && gap < 40 && document.readyState === 'complete') ? good + 1 : 0;
        if (good >= need || (waited > cap && gap && gap < 40) || waited > cap + 500) { start(); return; }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      /* frames never came (a background tab): go anyway rather than hold the dial */
      setTimeout(start, cap + 2500);
    }
    if (on) steady(begin, CAP, 3);
    api = {
      building: false,       /* true while `fn` runs under the dial: draw() then builds without the rise */
      enter: null,           /* the rise draw() left for the lift */
      /* `fn` builds the page: now if there is no pulse, otherwise when it has played */
      then: function (fn) {
        if (!on) { fn(); return; }
        due = fn;
        if (began && Date.now() - began >= MIN) ripe();
      },
      /* now, unless the lines are being drawn; then the moment they are at rest */
      calm: function (fn) { if (moving()) rest.push(fn); else fn(); },
      /* once the dial has gone; now if there is none. Never forgotten: after eight seconds it runs anyway. */
      after: function (fn) {
        if (!on && !lifting) { fn(); return; }
        var ran = false, once = function () { if (!ran) { ran = true; fn(); } };
        gone.push(once);
        setTimeout(once, 8000);
      },
      /* the heartbeat tapped from another tab of this page: play it over the page, then `fn`.
         Answers false when there is no pulse to play, and the caller goes straight on. */
      again: function (fn) {
        if (!can || on || lifting) return false;
        clearTimeout(timer);
        el.className = 'pulse-in again'; el.hidden = false;
        on = true; replay = true; waiting = false; began = 0; due = fn;
        requestAnimationFrame(begin);
        return true;
      },
      /* he tapped somewhere else while it was coming in: drop it */
      cancel: function () {
        if (!on || !replay) return;
        clearTimeout(timer);
        on = false; replay = false; due = null;
        el.hidden = true; el.className = 'pulse-in';
        each(rest); rest = [];
      }
    };
    return api;
  }());
  /* the price file needs no hold here: the pulse does not wait for it, its reading does (calm) */
  if (!ADM) MM.entry = { hold: function () { return function () {}; }, calm: pulse.calm, after: pulse.after };

  var session = ADM ? MM.auth.current() : MM.auth.require(MY ? 'my.html' : 'manager.html');
  if (!session) return;
  /* build 127: on the store My activity reads the store (js/manager-book.js). build 135: so does Team
     Pulse. Which rows a manager is handed is the database's decision (mm_can_see: his own team's), never
     this page's, so there is nothing here to keep closed any more. */
  /* Fail closed: Team Pulse is the sales manager's, My activity is a salesperson's who is on the team.
     Build 198: a director and the CCO open Team Pulse too (MM.auth.leads); the store hands each his own
     teams, the CCO every team. */
  if (ADM ? session.role !== 'admin' : MY ? MM.auth.member() === -1 : !MM.auth.leads()) { if (!ADM) location.replace('projects.html'); return; }

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* a name inside a sentence keeps its own direction: brokerage names are Latin or Arabic */
  var nm = function (s) { return '<bdi>' + esc(s) + '</bdi>'; };

  /* ---- words ---------------------------------------------------------
     A count needs a form for exactly one, and Arabic needs four: one,
     two, 3 to 10, and 11 up. [en one, en many, ar 1, ar 2, ar 3-10, ar 11+] */
  var NOUN = {
    company: ['company', 'companies', 'شركة واحدة', 'شركتان', 'شركات', 'شركة'],
    salesperson: ['sales agent', 'sales agents', 'مندوب مبيعات واحد', 'مندوبا مبيعات', 'مندوبي مبيعات', 'مندوب مبيعات'],
    meeting: ['meeting', 'meetings', 'اجتماع واحد', 'اجتماعان', 'اجتماعات', 'اجتماعاً'],
    deal: ['deal', 'deals', 'صفقة واحدة', 'صفقتان', 'صفقات', 'صفقة'],
    offer: ['offer', 'offers', 'عرض واحد', 'عرضان', 'عروض', 'عرضاً'],
    request: ['request', 'requests', 'طلب واحد', 'طلبان', 'طلبات', 'طلباً'],
    broadcast: ['broadcast', 'broadcasts', 'رسالة جماعية واحدة', 'رسالتان جماعيتان', 'رسائل جماعية', 'رسالة جماعية'],
    contract: ['contract', 'contracts', 'عقد واحد', 'عقدان', 'عقود', 'عقداً'],
    reservation: ['reservation', 'reservations', 'حجز واحد', 'حجزان', 'حجوزات', 'حجزاً'],
    cancellation: ['cancellation', 'cancellations', 'إلغاء واحد', 'إلغاءان', 'إلغاءات', 'إلغاءً'],
    post: ['WhatsApp post', 'WhatsApp posts', 'منشور واتساب واحد', 'منشوران على واتساب', 'منشورات واتساب', 'منشور واتساب'],
    pdf: ['offer PDF', 'offer PDFs', 'ملف PDF واحد', 'ملفان PDF', 'ملفات PDF', 'ملف PDF']
  };
  NOUN.orientation = ['orientation', 'orientations', 'جلسة تعريفية واحدة', 'جلستان تعريفيتان', 'جلسات تعريفية', 'جلسة تعريفية'];
  NOUN.workshop = ['workshop', 'workshops', 'ورشة عمل واحدة', 'ورشتا عمل', 'ورش عمل', 'ورشة عمل'];
  NOUN.day = ['day', 'days', 'يوم واحد', 'يومين', 'أيام', 'يوماً'];
  NOUN.special = ['special request', 'special requests', 'طلب خاص واحد', 'طلبان خاصان', 'طلبات خاصة', 'طلباً خاصاً'];
  NOUN.unstarted = ['not started', 'not started', 'مندوب واحد لم يبدأ بعد', 'مندوبان لم يبدآ بعد', 'لم يبدأوا بعد', 'لم يبدأوا بعد'];   /* the first month */
  NOUN.entry = ['entry', 'entries', 'إدخال واحد', 'إدخالان', 'إدخالات', 'إدخالاً'];
  /* ELIWAH 13 Dec 2026 */
  NOUN.visit = ['visit', 'visits', 'زيارة واحدة', 'زيارتان', 'زيارات', 'زيارة'];   /* build 47 */
  NOUN.client = ['direct client', 'direct clients', 'عميل مباشر واحد', 'عميلان مباشران', 'عملاء مباشرين', 'عميلاً مباشراً'];
  function count(n, k) {
    var N = NOUN[k];
    if (!AR) return n + ' ' + (n === 1 ? N[0] : N[1]);
    if (n === 1) return N[2];
    if (n === 2) return N[3];
    var r = n % 100;
    return MM.iso(n) + ' ' + (n === 0 || (r >= 3 && r <= 10) ? N[4] : N[5]);
  }
  var STATE = { active: t('Active'), quiet: t('Gone quiet'), inactive: t('Inactive'), never: t('Never asked') };
  var ORDER = ['active', 'quiet', 'inactive', 'never'];
  var KIND = { direct: t('Direct client'), special: t('Special request'), broadcast: t('Broadcast'), meeting: t('Meeting'), reservation: t('Reservation'), contract: t('Contract'), cancel: t('Cancelled reservation'), orientation: t('Orientation'), workshop: t('Workshop') };
  /* ELIWAH (build 13): Eliwah's lines */
  var PROD = { 'Shops': t('Shops'), 'Clinics': t('Clinics'), 'Offices': t('Offices'), 'Service apartments': t('Service apartments') };
  var CH = { post: t('WhatsApp post'), pdf: t('Offer PDF') };
  var WHYL = { 'Client withdrew': t('Client withdrew'), 'Payment not made': t('Payment not made'), 'Moved to another unit': t('Moved to another unit'), 'Other': t('Other') };
  var TITLE = { 'Sales Manager': t('Sales Manager'), 'Sales Director': t('Sales Director'), 'Assistant Sales Manager': t('Assistant Sales Manager'), 'Sales Supervisor': t('Sales Supervisor'), 'Senior Property Consultant': t('Senior Property Consultant'), 'Property Consultant': t('Property Consultant') };
  var MON = AR ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
               : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var prod = function (p) { return PROD[p] || p || ''; };
  var title = function (s) { return TITLE[s] || s; };

  var ICON = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    companies: '<path d="M4 20V6l7-2v16M11 20V9l9 2v9M3 20h18M7 9v0M7 13v0M15 14v0"/>',
    team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 14.3c2.1.8 3.5 2.9 3.5 5.7"/>',
    analysis: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    profile: '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    cal: '<rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M21 3L10 14M21 3l-6.5 18-4.5-7-7-4.5z"/>'
  };
  ICON.offer = ICON.send;
  ICON.my = '<path d="M3.9 4.5v14h16.2"/><path d="M7.4 18.5V13M12.4 18.5V9.4M17.5 18.5V6.8"/>';   /* build 155: Main Marks' new My activity icon (js/brand.js) */
  var svg = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>'; };

  /* a salesperson's bar is three: the sales app (another page), his own activity, his profile */
  var TABS = MY ? [['offer', t('Quick Offer')], ['my', t('My activity')], ['profile', t('Profile')]]
                : [['home', t('Home')], ['companies', t('Companies')], ['team', t('Team')], ['analysis', t('Analysis')], ['profile', t('Profile')]];

  function fail() {
    $('scr').innerHTML = '<section class="card"><h2>' + (MY ? t('My activity') : t('Manager view')) + '</h2><p class="note">' + t('The figures could not be loaded. Check the connection and open the page again.') + '</p>' +
      '<a class="btn ghost" href="projects.html">' + t('Open the sales app') + '</a></section>';
  }

  /* build 132: a sales agent's bar is drawn as soon as the page's words are in place, not when his
     figures arrive, so the bar he tapped on the page before is still there under his thumb while the
     pulse plays. Only "Quick Offer" answers until the page is built. (After DOMContentLoaded on
     purpose: js/i18n.js rewrites every [data-t] in the page then, and these buttons carry one.) */
  var started = false;
  function barFirst() {
    if (started || !MY) return;
    var asked = (location.hash || '').slice(1);
    $('tab').innerHTML = TABS.map(function (x) { return '<button type="button" data-t="' + x[0] + '"' + (x[0] === (asked === 'profile' ? 'profile' : 'my') ? ' aria-current="page"' : '') + '>' + svg(x[0]) + '<span>' + x[1] + '</span></button>'; }).join('');
    $('tab').classList.add('three');
    $('tab').hidden = false;
  }
  if (MY) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', barFirst); else barFirst();
    $('tab').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!started && b && b.dataset.t === 'offer') location.href = 'projects.html'; });
  }

  if (ADM) MM.pulse = function (B, H) { return start(B, H); };
  else MM.managerBook.load().then(function (B) { pulse.then(function () { start(B); }); }, function () { pulse.then(fail); });

  /* H (the admin only): { keep, label, draw, sheet, shut, toast, entry, go, make, report, history } */
  var WANT = null;   /* the dates to open on, while the older entries are being read */
  function start(B, H) {
    started = true;
    var TEAM = B.team, MGR = B.manager, ROOTMGR = MGR, SPAN = B.span, NOW = B.now, W12 = 83;   /* SPAN: how far back the entries on this page go (B.older reads the rest). W12: "Last 12 weeks", and how far back an entry may be dated (the store's rule) */
    /* `all` is the team's rows. `events` is what this page shows: the team's for the manager, and for a
       salesperson only the rows that carry his name (his own, a deal split with him, a visit he joined). */
    var ME = MY ? (B.me !== undefined ? B.me : MM.auth.member()) : -1, WHO = MY ? TEAM[ME] : MGR, all, events;
    /* build 135, ON THE STORE THE LIST OF NAMES IS LONGER THAN THE TEAM (js/manager-book.js says who is who):
         OWN   the sales agents he leads today, the first OWN names: the dial, "nothing sent yet", every count
         MINE  the names that are his to list: those, then himself (he sells too) and an agent since
               switched off. These two are listed only when a row of the twelve weeks carries their name.
         past MINE: a colleague of another team, named on a shared deal or visit and never listed.
       On the demo book, and on a sales agent's own page, both are simply the whole list. */
    var OWN = !MY && B.own !== undefined ? B.own : TEAM.length, MINE = !MY && B.mine !== undefined ? B.mine : TEAM.length, has = {};
    /* BUILD 47, A SALES AGENT CHANGES TEAM (Muhanad, 29 Dec 2026). An entry stays with the team and the manager of its day
       (js/manager-book.js). PRE: what his agents did before they came to him, company by company: read, marked, in no figure.
       A name marked `left` is an agent who did some of this team's work and is in another team now. */
    var PRE = {}, preAll = [];
    function tmAt(e) { return e.tm || (B.teamOf ? B.teamOf(e.m) : null); }
    function gone243(i) { return !!TEAM[i] && !!TEAM[i].left; }
    function load() {
      PRE = {}; preAll = !MY && B.pre ? B.pre() : []; preAll.forEach(function (e) { if (e.c !== null && e.c !== undefined) (PRE[e.c] || (PRE[e.c] = [])).push(e); });
      all = B.events(); events = MY ? all.filter(function (e) { return e.m === ME || e.m2 === ME; }) : all;
      has = {}; events.forEach(function (e) { has[e.m] = 1; if (e.m2 !== undefined) has[e.m2] = 1; });
    }
    load();
    /* a company an agent proposed and the admin has not ruled on yet says so beside its name */
    /* build 149: on a sales agent's own page, a company the admin gave to a colleague says where his request
       to serve it stands: waiting for her, or kept with the colleague (his offers there stay counted) */
    var book = B.companies.map(function (name, id) {
      var ask = MY && B.asked ? B.asked(id) : null;
      return { id: id, name: B.waiting && B.waiting(id) ? name + ' · ' + t('waiting for approval')
        : ask === 'waiting' ? name + ' · ' + t('waiting for approval')
        : ask === 'blocked' ? name + ' · ' + t('kept with a colleague by the admin') : name };
    });
    var count4 = {};

    /* ---- the state of each company with this team ---------------------
       On a given day (days ago): asked in the last 2 weeks = active, in the
       last 4 = gone quiet, earlier = inactive, never = never asked. */
    function stateAt(c, at) {
      var ds = c.asked.filter(function (d) { return d >= at; });
      if (!ds.length) return c.bf !== undefined && c.bf !== null ? 'inactive' : 'never';
      var age = Math.min.apply(null, ds) - at;
      return age < 14 ? 'active' : age < 28 ? 'quiet' : 'inactive';
    }
    function refresh() {
      count4 = { active: 0, quiet: 0, inactive: 0, never: 0 };
      /* build 138, THE ROWS ARE SORTED BY COMPANY ONCE. Until now every company read through every row,
         three times: nothing with 78 companies and 47 rows, ten million looks with the final list
         (about 2,000 companies, Muhanad, 2026-10-10) and a team's 5,000 rows, which a weaker phone took
         seconds over each time the page opened. Each company now gets its own rows, in the order they
         came, so every figure below is made from the same rows in the same order as before. */
      var byC = {}, byCT = {};
      var sort = function (list, into) { list.forEach(function (e) { if (e.c !== null && e.c !== undefined) (into[e.c] || (into[e.c] = [])).push(e); }); };
      sort(events, byC); if (MY) sort(all, byCT);
      book.forEach(function (c) {
        var ev = byC[c.id] || [];
        var mine = ev.filter(function (e) { return e.k === 'offer'; });
        c.asked = mine.map(function (e) { return e.d; });
        c.w = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        c.asked.forEach(function (d) { if (d < 84) c.w[11 - Math.floor(d / 7)]++; });
        c.total = mine.length;
        c.days = mine.length ? Math.min.apply(null, c.asked) : null;
        c.first = mine.length ? Math.max.apply(null, c.asked) : null;
        /* Round 1: what the company did before the entries on this page (c.past; c.bf = its last request then, in days ago) */
        c.past = B.past ? B.past(c.id) : null; c.bf = c.past ? c.past.last : null;
        if (c.bf !== null) { c.total += c.past.n; c.first = c.past.first; if (c.days === null) c.days = c.bf; }
        c.state = stateAt(c, 0);
        count4[c.state]++;
        c.noMeet = c.asked.filter(function (d) { return d < 30; }).length >= 6 && !(c.past && c.past.step >= 2) && !ev.some(function (e) { return e.k === 'meeting'; });
        c.req30 = c.asked.filter(function (d) { return d < 30; }).length;
        c.ev = ev;
        c.reqs = mine.slice().sort(function (a, b) { return b.d - a.d || a.t - b.t; });          /* oldest first */
        /* what followed a visit is judged on the TEAM's rows on both pages, so a salesperson reads the
           same outcome for his orientation as his manager does */
        c.evT = MY ? (byCT[c.id] || []) : c.ev;
        c.reqsT = MY ? c.evT.filter(function (e) { return e.k === 'offer'; }).sort(function (a, b) { return b.d - a.d || a.t - b.t; }) : c.reqs;
        c.step = stepAt(c, 0);
        var by = {}; mine.forEach(function (e) { if (!e.wait) by[e.m] = (by[e.m] || 0) + 1; });
        if (c.past) Object.keys(c.past.who).forEach(function (m) { by[m] = (by[m] || 0) + c.past.who[m]; });
        c.who12 = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (m) { return { m: +m, n: by[m] }; });
      });
    }

    /* ---- THE LADDER (build 119) ------------------------------------------
       How far a company has EVER got with this team; the gauge is whether it is talking to the team
       NOW. A company stands on one step, the highest it has reached, so a company can be on
       "Reserved" here and "Inactive" on the gauge. Muhanad asked what it meant, so the card says
       it in words and every step opens its companies. */
    var STEP = [[t('Never asked'), t('Never asked'), t('Has not sent your team a request yet.')], [t('Asked'), t('Asked, no meeting yet'), t('Has sent your team requests, and has not brought a client to a meeting.')],
      [t('Meeting'), t('Brought a meeting'), t('Has brought a client to a meeting. No reservation yet.')], [t('Reserved'), t('Reserved'), t('Has made a reservation. No contract yet.')], [t('Contract'), t('Contract'), t('Has signed a contract.')]];
    function stepAt(c, at) {
      var has = function (k) { return c.ev.some(function (e) { return e.k === k && e.d >= at; }); };
      return Math.max(c.past ? c.past.step : 0, has('contract') ? 4 : has('reservation') ? 3 : has('meeting') ? 2 : has('offer') ? 1 : 0);
    }
    function handled(c) { return c.who12.slice(0, 2).map(function (x) { return TEAM[x.m].name; }).join(AR ? '، ' : ', '); }

    /* ---- ORIENTATIONS AND WORKSHOPS (build 119) -----------------------------
       A visit is shown beside what followed it, never as a bare count: a visit is easy to log.
       THE RULES ARE MUHANAD'S (2026-10-06), in BUSINESS days: an orientation "led to a request" when
       the company's next request came within 7 business days; a workshop "led to a meeting" when a
       meeting followed within 14 business days. Friday is the day off, so it is never counted, and
       neither is the day of the visit itself. STILL OURS, to confirm: an orientation at a company
       that asked in the 14 days before it reads "was already asking". */
    var LED_REQUEST = 7, LED_MEETING = 14;
    var isVisit = function (e) { return e.k === 'orientation' || e.k === 'workshop'; };
    /* business days from a visit (days ago) to what followed it (days ago, the smaller number) */
    function businessDays(visit, next) { var n = 0, d; for (d = visit - 1; d >= next; d--) if (B.dateOf(d).getDay() !== 5) n++; return n; }
    function later(n) { return n === 0 ? t('the same day') : t('{n} later', { n: count(n, 'day') }); }
    function followed(v) {
      var c = book[v.c], was, next;
      /* build 220: over every team, what followed a visit is still judged on the rows of the visit's own team, as that
         team's manager reads it */
      var own = !B.manyTeams ? null : function (e) { var T = tmAt(v); return tmAt(e) === T || (e.tm2 || (e.m2 !== undefined ? B.teamOf(e.m2) : null)) === T; };
      var reqs = own ? c.reqsT.filter(own) : c.reqsT;
      if (v.k === 'orientation') {
        was = reqs.filter(function (e) { return e.d > v.d; });
        next = reqs.filter(function (e) { return e.d <= v.d; })[0];
        var b4 = was.length ? was[was.length - 1].d : c.bf;   /* its last request before the visit */
        if (b4 !== null && b4 !== undefined && b4 - v.d < 14) return { ok: false, text: t('was already asking') };
        if (next && businessDays(v.d, next.d) <= LED_REQUEST) return { ok: true, text: b4 !== null && b4 !== undefined ? t('asking again {when}', { when: later(v.d - next.d) }) : t('first request {when}', { when: later(v.d - next.d) }) };
        /* "yet" only while the 7 days are still running: after them a late request does not count, and the row must not say none came */
        return { ok: false, text: businessDays(v.d, 0) <= LED_REQUEST ? t('no request yet') : t('no request within 7 business days') };
      }
      var meets = (own ? c.evT.filter(own) : c.evT).filter(function (e) { return e.k === 'meeting'; }).sort(function (a, b) { return b.d - a.d; });
      was = meets.filter(function (e) { return e.d > v.d; });
      next = meets.filter(function (e) { return e.d <= v.d; })[0];
      if (next && businessDays(v.d, next.d) <= LED_MEETING) return { ok: true, text: was.length ? t('a meeting {when}', { when: later(v.d - next.d) }) : t('first meeting {when}', { when: later(v.d - next.d) }) };
      return { ok: false, text: businessDays(v.d, 0) <= LED_MEETING ? t('no meeting yet') : t('no meeting within 14 business days') };
    }

    /* ---- the dates ----------------------------------------------------- */
    /* build 144, "THIS WEEK" BEGINS ON SATURDAY (Muhanad's week since build 143: Saturday to Thursday, Friday off).
       It was the last seven days, so on one Team tab "This week" read 9 – 15 Oct, The week card under it
       10 – 15 Oct and the newest column 10 – 16 Oct. Now it is Saturday to today, the week the card counts. */
    var WEEK0 = 0; while (B.dateOf(WEEK0).getDay() !== 6) WEEK0++;
    var PERIODS = [['today', t('Today'), 0, 0], ['yest', t('Yesterday'), 1, 1], ['week', t('This week'), WEEK0, 0], ['month', t('Last 30 days'), 29, 0], ['all', t('Last 12 weeks'), W12, 0], ['c', t('Custom dates')]];
    /* the manager opens on today (is my team working); a salesperson on the last 30 days (his sales and his companies) */
    var period = MY ? { key: 'month', from: 29, to: 0 } : ADM ? H.keep.period || (H.keep.period = { key: 'month', from: 29, to: 0 }) : { key: 'today', from: 0, to: 0 }, menuOpen = false;
    /* ELIWAH 13 Dec 2026: after a change of team (setScope) the dates he had chosen come back, once */
    if (!MY && !ADM && B.teams) try {
      var kept = JSON.parse(sessionStorage.getItem('eli.pulse.keep') || 'null');
      sessionStorage.removeItem('eli.pulse.keep');
      if (kept && kept.period && typeof kept.period.from === 'number' && typeof kept.period.to === 'number' && kept.period.key) period = kept.period;
    } catch (e) { /* the day's dates, as always */ }
    if (WANT) { period = WANT; WANT = null; }
    if (B.older && period.from > SPAN) {
      WANT = period; started = false;
      return B.older().then(function () { start(B, H); }, function () { WANT = { key: 'month', from: 29, to: 0 }; start(B, H); });
    }
    function inP(e) { return e.d <= period.from && e.d >= period.to; }
    function fmt(ago) { var d = B.dateOf(ago); return d.getDate() + ' ' + MON[d.getMonth()]; }
    function hhmm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
    function iso(ago) { return B.iso(B.dateOf(ago)); }
    function agoOf(s) { var d = B.fromIso(s); return d ? Math.max(0, Math.min(Math.max(SPAN, B.first || 0), B.agoOf(d))) : null; }
    function recAgo(s) { var a = agoOf(s); return a === null ? null : Math.min(W12, a); }   /* the date typed on a form */
    function periodName() { var P = PERIODS.filter(function (x) { return x[0] === period.key; })[0]; return period.key === 'c' ? (period.from === period.to ? fmt(period.from) : fmt(period.from) + ' – ' + fmt(period.to)) : P[1]; }   /* build 146: one day chosen reads "8 Oct", not "8 Oct – 8 Oct" */
    /* the same dates in English, for a PDF's band (his rule: always English) */
    var MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function fmtEn(ago) { var d = B.dateOf(ago); return d.getDate() + ' ' + MON_EN[d.getMonth()]; }
    function rangeEn() { var y = B.dateOf(period.to).getFullYear(); return period.from === period.to ? fmtEn(period.from) + ' ' + y : fmtEn(period.from) + (B.dateOf(period.from).getFullYear() !== y ? ' ' + B.dateOf(period.from).getFullYear() : '') + ' – ' + fmtEn(period.to) + ' ' + y; }
    function rangeText() { var y = B.dateOf(period.to).getFullYear(); return period.from === period.to ? fmt(period.from) + ' ' + y : fmt(period.from) + (B.dateOf(period.from).getFullYear() !== y ? ' ' + B.dateOf(period.from).getFullYear() : '') + ' – ' + fmt(period.to) + ' ' + y; }
    /* build 144, A SPLIT DEAL IS HALF TO EACH, WHEREVER ONE PERSON'S SALES ARE ADDED UP (Muhanad's rule for the
       Team sales dial, 2026-10-12, now everywhere: "Give a split deal half the money to each agent everywhere",
       his yes of 2026-10-15). The dial gave half and the rows under it the whole, so on one Team tab Build
       Check read 40M on the dial and 59.5M on his row. `who`: the person whose figures these are; without
       it (the team, a company) a contract counts once, whole. The count of contracts stays one each: each
       of the two took part in it. */
    function tally(list, who) {
      var o = { direct: 0, special: 0, broadcast: 0, meeting: 0, reservation: 0, contract: 0, cancel: 0, orientation: 0, workshop: 0, value: 0 };
      list.forEach(function (e) { if (e.k === 'offer') o[e.c === null ? 'broadcast' : 'special']++; else o[e.k]++; if (e.k === 'contract') o.value += who !== undefined && e.m2 !== undefined ? e.v / 2 : e.v; });
      o.offers = o.special + o.broadcast;
      return o;
    }
    function distinct(list, key) { var s = {}; list.forEach(function (e) { if (e[key] !== null && e[key] !== undefined) s[e[key]] = 1; }); return Object.keys(s).map(Number); }
    function newest(a, b) { return a.d - b.d || b.t - a.t; }
    var workday = function (ago) { return B.dateOf(ago).getDay() !== 5; };

    var A = {};
    function compute() {
      var inPer = events.filter(inP);
      /* build 140, THE TEAM'S FIGURES ARE THE SALES AGENTS' (Muhanad, 2026-10-10: "No, sales agents only").
         An offer the manager sent himself WAITS in his own name until he hands it to the sales agent it
         was for (e.wait, js/manager-book.js). While it waits it is in no team figure, no list of the
         team's work and no comparison; the company it went to counts it all the same ("counted on that
         company page"), so A.byC, A.asked, A.reached and the company's own page keep reading every row.
         Once handed over it is that agent's row and is counted as any other. */
      var crewAll = MY ? events : events.filter(function (e) { return !e.wait; });
      var crewPer = MY ? inPer : inPer.filter(function (e) { return !e.wait; });
      A.waiting = MY ? [] : events.filter(function (e) { return e.wait && (ADM || e.m === B.me); }).sort(newest);
      A.handed = MY ? [] : events.filter(function (e) { return e.ho && !e.wait && e.by === B.me; }).sort(newest);
      A.waitPer = MY ? [] : inPer.filter(function (e) { return e.wait; });
      A.list = crewPer;
      A.tot = tally(crewPer, MY ? ME : undefined);
      var perC = {}; inPer.forEach(function (e) { if (e.c !== null && e.c !== undefined) (perC[e.c] || (perC[e.c] = [])).push(e); });
      A.byC = {}; book.forEach(function (c) { A.byC[c.id] = tally(perC[c.id] || [], MY ? ME : undefined); });
      A.effective = book.filter(function (c) { return A.byC[c.id].meeting > 0; }).length;
      /* ELIWAH 13 Dec 2026: the direct clients of these dates, and the companies the team (or he) sent to the admin */
      A.direct = (B.directs || []).filter(function (e) { return inP(e) && (MY || !e.wait); }).sort(newest);
      A.added = (B.opened || []).filter(function (x) { return x.d <= period.from && x.d >= period.to; });
      A.fresh = book.filter(function (c) { return c.first !== null && c.first <= period.from && c.first >= period.to; });
      var everyone = TEAM.map(function (p, i) {
        var mine = crewPer.filter(function (e) { return e.m === i || e.m2 === i; });
        return { id: i, name: p.name, title: p.title, code: p.code, off: !!p.off, n: tally(mine, i), companies: distinct(mine.filter(function (e) { return e.k === 'offer'; }), 'c').length, last: mine.slice().sort(newest)[0] || null,
          ho: mine.filter(function (e) { return e.ho && e.m === i; }).length };
      /* build 140: the manager himself is never among his sales agents, whatever row carries his name */
      }).filter(function (p) { return (p.id < OWN || (p.id < MINE && has[p.id] && (!ADM || p.last || gone243(p.id)))) && (MY || p.id !== B.me); })
        .sort(function (a, b) { return b.n.special - a.n.special || b.n.offers - a.n.offers || a.name.localeCompare(b.name); });
      /* build 47: those who left are in no list of the team; a table whose rows must add up to the team's total names them last (A.folk) */
      A.people = everyone.filter(function (p) { return !gone243(p.id); });
      A.former = everyone.filter(function (p) { return gone243(p.id); });
      A.folk = A.people.concat(A.former.filter(function (p) { return p.last; }).map(function (p) { return Object.assign({}, p, { name: p.name + ' (' + t('now in another team') + ')' }); }));
      /* the sales agents he leads today: who the day's dial and "nothing sent yet" are about */
      A.crew = A.people.filter(function (p) { return p.id < OWN; });
      A.maxOffers = Math.max.apply(null, A.people.map(function (p) { return p.n.offers; }).concat([0])) || 1;
      A.sending = A.crew.filter(function (p) { return p.n.offers > 0; }).length;
      A.deals = inPer.filter(function (e) { return e.k === 'reservation' || e.k === 'contract' || e.k === 'cancel'; }).sort(newest);
      /* build 144: "This week" on a Saturday is one day long and is still a week: the companies, not the day */
      A.single = period.from === period.to && period.key !== 'week';   /* one day: the page is about the TEAM; longer: about the COMPANIES */
      A.asked = distinct(inPer.filter(function (e) { return e.k === 'offer'; }), 'c');
      A.reached = distinct(inPer, 'c').length;
      /* compared to what: a normal day by this hour (the working days of the 28 before), or the same length of time just before */
      var len = period.from - period.to + 1, upTo = period.to === 0 ? NOW : 24 * 60, days = 0, d;
      /* build 144: "This week" is compared with last week up to the same day (Saturday to Thursday against
         Saturday to Thursday), not with the days just before it, which would start on a Friday */
      var lastWeek = period.key === 'week';
      var before = crewAll.filter(function (e) { return lastWeek ? e.d >= period.to + 7 && e.d <= period.from + 7 : e.d > period.from && e.d <= period.from + (A.single ? 28 : len); });
      for (d = period.from + 1; d <= period.from + 28; d++) if (workday(d)) days++;
      /* build 146, THE FIRST WEEKS STAY SILENT (audit of 2026-10-10, item 7): a comparison is made only when the
         team's own record covers the whole time it is compared with. In a team's first weeks "12 more than a normal
         day" compared with days nobody worked yet. `since`: how many days ago the first entry of these people is. */
      var since = crewAll.reduce(function (m, e) { return Math.max(m, e.d); }, B.first || -1);
      A.normal = A.single && period.from + 28 <= SPAN && since >= period.from + 28 ? Math.round(before.filter(function (e) { return e.k === 'offer' && e.c !== null && e.t <= upTo; }).length / days) : null;
      A.prev = (!A.single && period.from + len <= SPAN && since >= (lastWeek ? period.from + 7 : period.from + len)) ? tally(before, MY ? ME : undefined) : null;
      A.prevBase = lastWeek ? 'lastweek' : 'before';
      /* who changed: each company's state the day before these dates, against today */
      A.delta = null; A.changed = [];
      if (!A.single && period.from + 1 <= SPAN - 14) {
        A.delta = { active: 0, quiet: 0, inactive: 0, never: 0 };
        book.forEach(function (c) { c.was = stateAt(c, period.from + 1); A.delta[c.state]++; A.delta[c.was]--; if (c.was !== c.state) A.changed.push(c); });
        var RANK = { quiet: 0, inactive: 1, active: 2, never: 3 };
        A.changed.sort(function (a, b) { return RANK[a.state] - RANK[b.state] || b.total - a.total; });
      }
      A.visits = inPer.filter(isVisit).sort(newest).map(function (e) { return { e: e, f: followed(e) }; });
      A.led = { orientation: 0, workshop: 0 };
      A.visits.forEach(function (x) { if (x.f.ok) A.led[x.e.k]++; });
      A.move = A.delta && !MY ? movement() : null;
      /* a salesperson's page: his reservations still open today, and what he entered in the dates (an
         offer is never entered, it is counted when it is sent; a cancellation is the manager's) */
      /* build 135: the manager's Record offers his team's open reservations for a contract, the same way */
      /* build 47: an open reservation is signed or cancelled by whoever leads its agent TODAY (the store's rule), whichever team it counts for */
      A.open = events.filter(function (e) { return e.k === 'reservation' && !e.end && !(gone243(e.m) && !(e.m2 !== undefined && e.m2 < OWN)); }).concat(preAll.filter(function (e) { return e.k === 'reservation' && !e.end; })).sort(newest);
      /* newest first; two entries made in the same minute keep the later one on top, so what he just saved is the first row */
      A.entered = MY ? inPer.filter(function (e) { return e.k !== 'offer' && e.k !== 'cancel'; }).sort(function (a, b) { return newest(a, b) || (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || String(b.id).localeCompare(String(a.id)); }) : [];
      A.salesByC =book.map(function (c) { return { c: c, v: A.byC[c.id].value, n: A.byC[c.id].contract }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.v - a.v; });
    }

    /* ---- small pieces --------------------------------------------------- */
    var look = { tab: MY ? 'my' : 'home', filter: 'all', query: '', deck: 0, mv: 0, grp: {}, all: {} };
    if (ADM) look = H.keep.look || (H.keep.look = look);
    function weekLabel(i) { return t('Week of {date}', { date: fmt((11 - i) * 7 + 6) }); }
    /* build 144: the strip follows the dates (spanCols) where a list is about the dates; `cols` null = the twelve weeks */
    function strip(c, cols) {
      if (!cols) return strip12(c);
      var cells = cols.map(function (k) { return k.later ? null : c.asked.filter(function (d) { return d <= k.from && d >= k.to; }).length; });
      return '<span class="strip" role="img" aria-label="' + esc(cols[0].day ? t('Requests on each day of these dates') : cols[0].month ? t('Requests in each month of these dates') : t('Requests in each week of these dates')) + '">' + cells.map(function (n, i) { return '<i class="' + (n ? 'on' + Math.min(3, n) : '') + (n === null ? ' later' : '') + '" title="' + esc(colRange(cols[i])) + ': ' + (n === null ? '·' : n) + '"></i>'; }).join('') + '</span>';
    }
    function strip12(c) { return '<span class="strip" role="img" aria-label="' + esc(t('Requests in each of the last 12 weeks')) + '">' + c.w.map(function (n, i) { return '<i class="' + (n ? 'on' + Math.min(3, n) : '') + '" title="' + esc(weekLabel(i)) + ': ' + n + '"></i>'; }).join('') + '</span>'; }
    function pill(state, beat) { return '<span class="pill ' + (beat && state === 'quiet' ? 'q' : '') + '"><i class="s-' + state + '"></i>' + STATE[state] + '</span>'; }
    function ago(c) { return c.days === null && PRE[c.id] && PRE[c.id].some(function (e) { return e.k === 'offer'; }) ? t('Asked before your team, {date}', { date: fmt(Math.min.apply(null, PRE[c.id].filter(function (e) { return e.k === 'offer'; }).map(function (e) { return e.d; }))) }) : c.days === null ? t('No request yet') : c.days === 0 ? t('Asked today') : c.days === 1 ? t('Last asked yesterday') : t('Last asked {n} days ago', { n: c.days }); }
    function num(n) { return '<b data-n="' + n + '">' + n + '</b>'; }
    function mil(v) { return String(Math.round(v / 1e5) / 10); }
    function money(v) { return t('EGP {n}M', { n: mil(v) }); }
    function when(e) { return e.d === 0 ? hhmm(e.t) : fmt(e.d); }
    /* THE WEEK BARS (build 118; Muhanad: the bars "do not give me details, how many requests, what this
       date means"). Every column now prints its own number, the dates run under the chart, and a column
       says its week in words when the pointer, the keyboard or a finger reaches it.
       weeks: [{ n, info }], oldest first. */
    var barInfo = [];
    /* `glass`: the name under which the caller kept what each week holds (GB), for a chart whose columns open
       to a pane of glass (openGlass); without it a column only says its week in the line below */
    function bars(weeks, cls, glass) {
      /* build 144: any number of columns (spanOf); the column of the day chosen is the one lit, else the newest
         that holds something, else the newest day that has come */
      var N = weeks.length, max = Math.max.apply(null, weeks.map(function (w) { return w.n; })) || 1, pick = N - 1, i;
      while (pick > 0 && weeks[pick].later) pick--;
      for (i = N - 1; i >= 0; i--) if (weeks[i].n) { pick = i; break; }
      for (i = 0; i < N; i++) if (weeks[i].on) pick = i;
      barInfo = weeks.map(function (w) { return w.info; });
      return '<div class="chart"' + (glass ? ' data-gb="' + glass + '"' : '') + '><div class="big ' + (cls || '') + '">' + weeks.map(function (w, k) {
        return '<button type="button" class="col' + (k === pick ? ' on' : '') + (w.later ? ' later' : '') + '" data-w="' + k + '" style="--d:' + k + '" aria-label="' + esc(w.info) + '">' + (w.mark ? '<em>' + esc(w.mark) + '</em>' : '') + '<b>' + (w.n || '') + '</b><i class="' + (w.n ? '' : 'z') + '" style="--h:' + (w.n ? Math.max(.1, w.n / max).toFixed(3) : '.05') + '"></i></button>';
      }).join('') + '</div>' + (weeks[0].lab !== undefined
        /* build 144: a name under each column (the day, or the Saturday a week begins), every one when they fit */
        ? '<div class="wk per" style="grid-template-columns:repeat(' + N + ',1fr)">' + weeks.map(function (w, k) { return '<span>' + (N <= 7 || k % Math.ceil(N / 6) === 0 ? esc(w.lab) : '') + '</span>'; }).join('') + '</div>'
        : '<div class="wk">' + [0, 3, 6, 9].map(function (k) { return '<span>' + fmt(weekFirst(k)) + '</span>'; }).join('') + '</div>') +
        '<p class="barinfo" id="barinfo" aria-live="polite">' + esc(weeks[pick].info) + '</p></div>';
    }
    function barPick(col) {
      /* build 143: the words are the column's own (its label), so several charts can stand in one sheet */
      var box = col.closest('.chart'), info = col.getAttribute('aria-label');
      if (!box || info === null) return;
      [].forEach.call(box.querySelectorAll('.col'), function (c) { c.classList.toggle('on', c === col); });
      box.querySelector('.barinfo').textContent = info;
    }
    /* build 143, A WEEK BEGINS ON SATURDAY, IN EVERY CHART AND EVERY REPORT (Muhanad, 2026-10-12, on a pane
       whose days ran Tuesday to Monday: "make the days start from the begining of the week not the last day in
       the weeks"; then, asked about the other charts: "yes make it in the company chart as well"). The twelve
       weeks used to be seven days counted back from today, again and again. They are the weeks of the calendar
       now, Saturday to Friday, as "The week" card begins its week: the newest column is this week as far as it
       has gone (its last day is below zero until Friday comes), and what is older than the twelfth Saturday is
       not drawn, where it used to be added to the first column. */
    var SAT = null;
    function satAgo() { if (SAT === null) { SAT = 0; while (B.dateOf(SAT).getDay() !== 6) SAT++; } return SAT; }
    function weekFirst(k) { return satAgo() + 7 * (11 - k); }
    function weekRange(i) { return fmt(weekFirst(i)) + ' – ' + fmt(weekFirst(i) - 6); }
    /* 12 weeks of one list of events, each described by `describe(events of that week) -> { n, text }`;
       `ev` is what the week holds, for the pane a column opens */
    function weeksOf(list, describe) {
      var w = [], i, sat = satAgo();
      for (i = 0; i < 12; i++) w.push([]);
      list.forEach(function (e) { var back = Math.max(0, Math.ceil((e.d - sat) / 7)); if (back < 12) w[11 - back].push(e); });
      return w.map(function (ev, k) { var d = describe(ev); return { n: d.n, mark: d.mark || '', ev: ev, from: weekFirst(k), to: weekFirst(k) - 6, range: weekRange(k), info: weekRange(k) + ': ' + d.text }; });
    }
    /* build 144, EVERY CHART DRAWS THE DATES CHOSEN (Muhanad, 2026-10-15: "we want to have the filteration is relevant
       to what it shows as when we select 1 week and i open for example the agent card i can see a 12 week graph which
       i think might be confusing the same thing in the team tap and the company tap"; his yes to the rule on the mock,
       https://claude.ai/artifact/DjD3uk7tRSrWCeaPVy7rdR). One rule for the charts on a sheet and the strip on a row:
         - one day: the days of its week, Saturday first, the day chosen lit (one column alone says nothing);
         - This week: a column a day, Saturday to Thursday; the days still to come stand empty;
         - custom dates up to 14 days: a column a day;
         - Last 30 days and longer custom dates: a column a week, each from Saturday, the first and last cut to
           the dates;
         - Last 12 weeks: the twelve weeks, as before (weeksOf).
       A Friday has a column only when something was entered on it: it is the day off.
       NOT FOLLOWING THE DATES, ON PURPOSE: the strip on the Gone quiet and Inactive lists (a company is on them
       because of the weeks before today, and their column says "Requests, 12 weeks"), and the PDF reports, whose
       weekly chart already marks the chosen dates in orange inside the twelve weeks. */
    function spanCols() {
      var out = [], len = period.from - period.to + 1, s, f, d;
      if (period.key === 'all') return null;
      var off = function (d) { return d !== period.to && B.dateOf(d).getDay() === 5 && !events.some(function (e) { return e.d === d; }); };
      if (A.single || period.key === 'week' || len <= 14) {
        if (A.single || period.key === 'week') { s = period.to; while (B.dateOf(s).getDay() !== 6) s++; f = s - 6; } else { s = period.from; f = period.to; }
        for (d = s; d >= f; d--) if (!off(d)) out.push({ from: d, to: d, day: true, later: d < 0, on: A.single && d === period.to });
        return out;
      }
      /* Round 1: more than fourteen weeks is drawn a column a month */
      if (len > 98) {
        for (s = period.from; s >= period.to; s = f - 1) { d = B.dateOf(s); f = Math.max(period.to, B.agoOf(new Date(d.getFullYear(), d.getMonth() + 1, 0))); out.push({ from: s, to: f, day: false, month: true, later: false, on: false }); }
        return out;
      }
      s = period.from; while (B.dateOf(s).getDay() !== 6) s++;
      for (; s >= period.to; s -= 7) out.push({ from: Math.min(s, period.from), to: Math.max(s - 6, period.to), day: false, later: false, on: false });
      return out;
    }
    function colRange(c) { return c.day ? DAY[B.dateOf(c.from).getDay()] + ' ' + fmt(c.from) : c.from === c.to ? fmt(c.from) : fmt(c.from) + ' – ' + fmt(c.to); }
    /* the columns of one list of events in the dates chosen, as weeksOf gives the twelve weeks */
    function spanOf(list, describe) {
      var cols = spanCols();
      if (!cols) return weeksOf(list, describe);
      return cols.map(function (c) {
        var ev = c.later ? [] : list.filter(function (e) { return e.d <= c.from && e.d >= c.to; }), d = describe(ev), range = colRange(c);
        return { n: d.n, mark: d.mark || '', ev: ev, from: c.from, to: c.to, day: c.day, later: c.later, on: c.on, range: range,
          lab: c.day ? DAY[B.dateOf(c.from).getDay()] : c.month ? MON[B.dateOf(c.from).getMonth()] : fmt(c.from), info: range + ': ' + (c.later ? t('still to come') : d.text) };
      });
    }
    /* what a chart covers, for its heading */
    function spanName(cols) { return !cols ? t('12 weeks') : cols[0].day ? fmt(cols[0].from) + ' – ' + fmt(cols[cols.length - 1].from) : periodName(); }
    function extras(n) {
      var out = [];
      if (n.meeting) out.push(count(n.meeting, 'meeting'));
      if (n.reservation) out.push(count(n.reservation, 'reservation'));
      if (n.contract) out.push(count(n.contract, 'contract'));
      if (n.cancel) out.push(count(n.cancel, 'cancellation'));
      if (n.orientation) out.push(count(n.orientation, 'orientation'));
      if (n.workshop) out.push(count(n.workshop, 'workshop'));
      return out;
    }
    function companyWeeks(id, span) {
      return (span ? spanOf : weeksOf)(events.filter(function (e) { return e.c === id; }), function (ev) {
        var n = tally(ev), who = {};
        ev.forEach(function (e) { if (e.k === 'offer') who[e.m] = (who[e.m] || 0) + 1; });
        var by = MY ? '' : Object.keys(who).sort(function (a, b) { return who[b] - who[a]; }).map(function (m) { return TEAM[m].name + ' ' + who[m]; }).join(AR ? '، ' : ', ');
        return { n: n.special, mark: ev.filter(isVisit).map(function (e) { return KIND[e.k].charAt(0); })[0], text: [n.special ? count(n.special, 'request') : t('no requests')].concat(extras(n), by ? [by] : []).join(' · ') };
      });
    }
    function personWeeks(id) {
      return weeksOf(events.filter(function (e) { return e.m === id || e.m2 === id; }), function (ev) {
        var n = tally(ev), comps = distinct(ev.filter(function (e) { return e.k === 'offer'; }), 'c').length;
        return { n: n.offers, text: (n.offers ? [count(n.special, 'request'), count(n.broadcast, 'broadcast'), count(comps, 'company')] : [t('nothing sent')]).concat(extras(n)).join(' · ') };
      });
    }
    /* build 143, A SALES AGENT'S TWELVE WEEKS, ONE KIND OF WORK AT A TIME (Muhanad, 2026-10-12: "having this
       graph seperate stating with bodcasts then a swipe will move it to specail request another swipe move it
       to orentations another swipe workshops another swipe meetings another swipe reservations another swipe
       done deals"). One chart for each, in his order; a swipe or a tap on its name moves on. */
    var PD = [['broadcast', t('Broadcasts'), 'broadcast'], ['special', t('Special requests'), 'special'], ['orientation', t('Orientations'), 'orientation'], ['workshop', t('Workshops'), 'workshop'],
      ['meeting', t('Meetings'), 'meeting'], ['reservation', t('Reservations'), 'reservation'], ['contract', t('Contracts'), 'contract']];
    /* GB: what each column of a chart holds, by the chart's name, kept for the pane of glass a tap on a column
       opens (openGlass): { label, head, who, w: [the events of each week], kinds } */
    var GB = {}, glassFrom = null;
    function personDeck(id) {
      var all = events.filter(function (e) { return e.m === id || e.m2 === id; });
      return '<div class="chips slide" id="pdTabs">' + PD.map(function (k, i) { return '<button class="chip" type="button" data-pd="' + i + '" aria-pressed="' + (i === 0) + '">' + k[1] + '</button>'; }).join('') + '</div>' +
        '<div class="deck" id="pd">' + PD.map(function (k, i) {
          var W = spanOf(all.filter(function (e) { return kindOf(e) === k[0]; }), function (ev) { return { n: ev.length, text: count(ev.length, k[2]) }; });
          GB['p' + i] = { label: k[1], head: k[1], who: nm(TEAM[id].name), c: W };
          return '<div class="dslide">' + bars(W, 'ink', 'p' + i) + '</div>';
        }).join('') + '</div><div class="dots" id="pdDots" aria-hidden="true">' + PD.map(function (k, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div>';
    }
    /* build 143, A COLUMN OF A SALES AGENT'S CHART OPENS TO WHAT IT HOLDS (Muhanad, 2026-10-12: "if he click on
       any of the candles a glassy with the same feel of the app pop up having the app background blur a little
       bit and show him the details of what he clicked on"). A pane of glass over the sheet, the app blurred
       behind it: the kind of work, whose it is, the week, and each entry of that week, newest first, as the
       feed draws them (an entry still opens to its own sheet). A week that holds nothing opens nothing: the
       line under the chart already says so. The two elements are made here, on the first tap, so neither
       page's markup changes. */
    function openGlass(col) {
      var box = col.closest('.chart'), G = box && GB[box.getAttribute('data-gb')], w = +col.dataset.w, C = G && G.c[w];
      var list = C && C.ev, g = $('glass'), v, range = C && C.range;
      if (!list || !list.length) return;
      if (!g) {
        v = document.createElement('div'); v.className = 'gveil'; v.id = 'gveil';
        g = document.createElement('div'); g.className = 'glass'; g.id = 'glass'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true');
        document.body.appendChild(v); document.body.appendChild(g);
        v.addEventListener('click', closeGlass);
        void g.offsetWidth;                                               /* so the first one rises like the rest */
      }
      glassFrom = col;
      g.setAttribute('aria-label', G.label + ' · ' + range);
      g.innerHTML = '<button class="x" id="closeGlass" type="button" aria-label="' + esc(t('Close')) + '">✕</button>' +
        '<div><h3>' + G.head + ' <b>' + list.length + '</b></h3><p class="role">' + (G.who ? G.who + ' · ' : '') + '<bdi>' + range + '</bdi></p></div>' + glassDays(list, C.from, C.to, G.kinds);
      g.scrollTop = 0;
      g.classList.add('on'); $('gveil').classList.add('on');
      $('closeGlass').addEventListener('click', closeGlass);
      $('closeGlass').focus({ preventScroll: true });
    }
    /* THE PANE, DAY BY DAY (Muhanad, 2026-10-12, on the first pane, one row after another: "it is hard to see
       the dates and know how many was sent each day ... have them in a way that is easier of the eye"). First
       the week at a glance: its seven days, each with its number, a day with nothing dimmed. Then one block
       for each day that holds something: the day and its number once, and under it the hour of each entry
       and who it was for. The kind is the pane's heading, so a row does not repeat it. `from` is the week's
       first day, its Saturday, as days ago; a day still to come (below zero) shows a dot, not a nought. */
    function glassDays(list, from, to, kinds) {
      var by = {}, d, strip = '', out = '';
      list.forEach(function (e) { (by[e.d] = by[e.d] || []).push(e); });
      /* build 144: a column of one day opens on that day alone, with no row of days above it */
      for (d = from; d >= to && from !== to; d--) {
        strip += '<div><small>' + DAY[B.dateOf(d).getDay()] + '</small><b' + (by[d] ? '' : ' class="none"') + '>' + (by[d] ? by[d].length : d < 0 ? '·' : 0) + '</b><span>' + B.dateOf(d).getDate() + '</span></div>';
      }
      /* his next word (2026-10-12): "organize the days better and maybe do the trick that we do in the excel
         sheet tables one day is darker in color the other lighters". So the days run in the order of the row
         above them, the first day of the week first and each day's entries from its morning on, and each day
         is a block of its own, one a shade darker, the next a shade lighter (css: .gl-days). */
      for (d = from; d >= to; d--) {
        if (!by[d]) continue;
        out += '<div class="gl-day"><p><span>' + DAY[B.dateOf(d).getDay()] + ' · ' + fmt(d) + '</span><b>' + by[d].length + '</b></p><div class="feed">' + by[d].slice().sort(function (a, b) { return a.t - b.t; }).map(function (e) {
          var how = sentHow(e), tap = (!MY || !!B.removeWhy) && (ADM || e.k !== 'offer' || !!B.removeWhy);
          return '<div' + (tap ? ' class="tap" role="button" tabindex="0" data-e="' + esc(e.id) + '"' : '') + '><time>' + hhmm(e.t) + '</time><span>' + (kinds ? KIND[kindOf(e)] + sentTimes(e) + corrPill(e, !tap) + '<small>' + (MY ? '' : people(e) + ' · ') + detail(e) + '</small>'
            : e.c !== null ? nm(book[e.c].name) + sentTimes(e) + corrPill(e, !tap) + '<small>' + detail(e) + '</small>' : detail(e) + sentTimes(e) + corrPill(e, !tap)) +
            (how ? '<small class="how">' + how + '</small>' : '') + '</span></div>';
        }).join('') + '</div></div>';
      }
      return (strip ? '<div class="gl-week" aria-hidden="true">' + strip + '</div>' : '') + '<div class="gl-days">' + out + '</div>';
    }
    /* answers whether a pane was open, so Escape closes the pane first and the sheet only after */
    function closeGlass() {
      var g = $('glass');
      if (!g || !g.classList.contains('on')) return false;
      g.classList.remove('on'); $('gveil').classList.remove('on');
      if (glassFrom && document.contains(glassFrom)) glassFrom.focus({ preventScroll: true });
      glassFrom = null;
      return true;
    }
    function pdMark(i) {
      var tabs = $('pdTabs'), dots = $('pdDots'), on;
      if (!tabs || !dots) return;
      [].forEach.call(tabs.children, function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
      [].forEach.call(dots.children, function (b, n) { b.className = n === i ? 'on' : ''; });
      /* the name of the chart on screen is brought into view in its own row; the sheet itself does not move */
      on = tabs.children[i];
      if (on) tabs.scrollTo({ left: on.offsetLeft - tabs.firstElementChild.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
    }
    function pdTo(i) {
      var k = $('pd');
      if (!k || !k.children[i]) return;
      k.scrollTo({ left: k.children[i].offsetLeft - k.firstElementChild.offsetLeft, behavior: 'smooth' });
      pdMark(i);
    }
    function pdInit() {
      var k = $('pd'), timer;
      if (k) k.addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(function () { if ($('pd') === k) pdMark(deckAt(k)); }, 80); });
    }
    function teamWeeks() {
      return weeksOf(events, function (ev) { var n = tally(ev); return { n: n.special, text: '' }; });
    }
    function kindOf(e) { return e.k === 'offer' ? (e.c === null ? 'broadcast' : 'special') : e.k; }
    /* build 140: an offer sent for a sales agent says so wherever it is listed */
    function sentBy(e) { return MY ? t('sent by your manager') : e.by === B.me ? t('sent by you') : t('sent by {name}', { name: nm(TEAM[e.by] ? TEAM[e.by].name : '') }); }
    function people(e) { return e.wait ? (ADM || e.m !== B.me ? nm(TEAM[e.m].name) + ' · ' + t('to hand over') : t('Sent by you · to hand over')) : isVisit(e) ? nm(TEAM[e.m].name) + (e.m2 !== undefined ? ' + ' + nm(TEAM[e.m2].name) : '') : e.m2 !== undefined ? t('{a} + {b} (split)', { a: nm(TEAM[e.m].name), b: nm(TEAM[e.m2].name) }) : nm(TEAM[e.m].name); }
    function what(e) { return KIND[kindOf(e)] + (e.k === 'direct' && e.cl ? ' · ' + nm(e.cl.name) : e.c !== null && e.c !== undefined ? ' · ' + nm(book[e.c].name) : '') + mgChip(e); }
    /* ELIWAH 13 Dec 2026 (Najm's margin): an offer sent raised says by how much, and the list price on a tap */
    function mgChip(e) {
      if (!e.mg) return '';
      return ' <button class="why mgx" type="button" aria-expanded="false"><bdi>+' + e.mg + '%</bdi></button><span class="why-tip" role="note">' + esc(t('Sent {p}% above the list price', { p: e.mg }) + (e.lv ? ' · ' + t('list {a} · sent {b}', { a: money(e.lv), b: money(e.v || 0) }) : '')) + '</span>';
    }
    /* build 129: HOW MANY TIMES A BROADCAST WENT, and what that means in plain words (Muhanad: "if the
       user hovers on it he gets an explanation ... in very simple words"). A laptop shows it on hover,
       a phone on a tap (the click handler at the foot of this file); the words sit in the page, so a
       screen reader has them too. Only on a row the store gave a count for. */
    /* build 134 (Muhanad, 2026-10-09): A SPECIAL REQUEST SAYS IT TOO, when the same unit went again to the
       same company within ten minutes and the store counted it once. Not on a request sent once: that
       is every request, and the line would be noise. */
    function sentTimes(e) {
      if (e.k !== 'offer' || !e.n || (e.c !== null && e.n < 2)) return '';
      var tip = e.c !== null
        ? t('This offer was sent {n} times to the same company within ten minutes. The same unit sent again to the same company counts as one special request, even on another payment plan.', { n: e.n })
        : e.n === 1
        ? t('This offer was sent once. WhatsApp takes only a few chats each time, so sending it again to more chats still counts as one broadcast.')
        : t('This offer was sent {n} times. WhatsApp takes only a few chats each time, so one offer needs many sends. It counts as one broadcast.', { n: e.n });
      return ' · <button class="why" type="button" aria-expanded="false">' + (e.n === 1 ? t('sent once') : t('sent {n} times', { n: e.n })) + '</button><span class="why-tip" role="note">' + esc(tip) + '</span>';
    }
    /* build 134, HOW AND WHEN IT WENT, on a row sent more than once (his words: "send twice showing one
       pdf one post and the time ofcourse"). Sent twice, once each way: each send with its own time,
       "WhatsApp post 06:27 · Offer PDF 06:31". Otherwise how many of each, then the first and the last
       time. A row the store kept before it counted this says only what it knows: the times, or nothing. */
    function sentHow(e) {
      if (e.k !== 'offer' || !e.n || e.n < 2) return '';
      var known = e.np !== undefined && e.nq !== undefined, timed = e.lt !== undefined;
      var at = function (m) { return '<bdi>' + hhmm(m) + '</bdi>'; };
      if (known && timed && e.n === 2 && e.np === 1 && e.nq === 1 && e.ch && e.lc && e.lc !== e.ch && e.lt >= e.t) return CH[e.ch] + ' ' + at(e.t) + ' · ' + CH[e.lc] + ' ' + at(e.lt);
      var out = [];
      if (known && e.np) out.push(count(e.np, 'pdf'));
      if (known && e.nq) out.push(count(e.nq, 'post'));
      /* the first and the last time; within one minute the row's own time has said it already */
      if (timed && e.lt !== e.t) out.push('<bdi>' + hhmm(Math.min(e.t, e.lt)) + ' – ' + hhmm(Math.max(e.t, e.lt)) + '</bdi>');
      return out.join(' · ');
    }
    function unitText(e) { return nm(prod(e.p) + ' ' + e.u) + (e.area ? ' · ' + t('{n} m²', { n: e.area }) : '') + (e.v ? ' · ' + money(e.v) : ''); }
    function detail(e) { return (isVisit(e) ? followed(e).text : e.u ? unitText(e) : [e.k === 'meeting' && e.pj && B.projectName && B.projectName(e.pj) ? nm(B.projectName(e.pj)) : '', prod(e.p), e.k === 'meeting' && e.on ? t('Online') : '', e.ch ? CH[e.ch] : ''].filter(Boolean).join(' · ')) + (e.ho && !e.wait ? ' · ' + sentBy(e) : ''); }
    /* build 136: on the manager's page an ENTRY in a feed opens to its own sheet (who entered it, and the
       way to remove it with a reason). An offer is not an entry: it was sent, and it stays as it is. */
    function feed(list, withName) {
      return '<div class="feed">' + list.map(function (e) { var how = sentHow(e), tap = (!MY || !!B.removeWhy) && (ADM || e.k !== 'offer' || !!B.removeWhy); return '<div' + (tap ? ' class="tap" role="button" tabindex="0" data-e="' + esc(e.id) + '"' : '') + '><time>' + when(e) + '</time><span>' + what(e) + sentTimes(e) + corrPill(e, !tap) + '<small>' + [withName ? people(e) : '', detail(e)].filter(Boolean).join(' · ') + (e.k === 'cancel' ? ' · ' + WHYL[e.why] : '') + '</small>' + (how ? '<small class="how">' + how + '</small>' : '') + '</span></div>'; }).join('') + '</div>';
    }
    function kv(list) { return '<div class="kv' + (list.length === 4 ? ' k4' : '') + '">' + list.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>'; }

    /* ---- the half-dial gauge -------------------------------------------- */
    /* build 136 (Muhanad, 2026-10-10): A NUMBER UNDER THE DIAL EXPLAINS ITSELF. He read "13 special requests"
       in the dial and "2 · Sent a special request" under it, and could not tell that the 2 counts PEOPLE.
       His choice: no more words on the card ("it would be a lot of wording"); the number says what it
       counts when the pointer reaches it (a laptop) or it is tapped (a phone), the way "sent 2 times"
       does. `tip` is that one line; without it the number is drawn as before. */
    function legend(segs) {
      return '<div class="legend">' + segs.map(function (g) {
        var d = g.delta ? ' <small><bdi>' + (g.delta > 0 ? '+' : '−') + Math.abs(g.delta) + '</bdi></small>' : '';
        var fig = '<b><span data-n="' + g.n + '">' + g.n + '</span>' + d + '</b><span>' + g.label + '</span>';
        return '<div class="lg"><i class="s-' + g.k + '"></i>' + (g.tip ? '<button class="why" type="button" aria-expanded="false">' + fig + '</button><span class="why-tip" role="note">' + esc(g.tip) + '</span>' : fig) + '</div>';
      }).join('') + '</div>';
    }
    /* segs: [{ k: colour, n, label, delta }] */
    function gauge(segs, big, small) {
      var N = segs.reduce(function (a, g) { return a + g.n; }, 0) || 1, half = Math.PI * 100, off = 0, path = 'M 20 116 A 100 100 0 0 1 220 116';
      var arcs = segs.map(function (g, i) {
        var len = half * g.n / N;
        var a = '<path class="arc c-' + g.k + '" style="--k:' + i + ';--c:' + (half * 2).toFixed(1) + '" d="' + path + '" stroke-dasharray="' + Math.max(0, len - 4).toFixed(1) + ' ' + (half * 2).toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '"/>';
        off += len;
        return g.n ? a : '';
      }).join('');
      return '<svg class="gauge" viewBox="0 0 240 128" role="img" aria-label="' + esc(segs.map(function (g) { return g.n + ' ' + g.label; }).join(', ')) + '">' + arcs +
        '<text x="120" y="98" text-anchor="middle" font-size="46" font-weight="800" data-n="' + big + '">' + big + '</text><text x="120" y="118" text-anchor="middle" font-size="11" opacity=".6">' + small + '</text></svg>' + legend(segs);
    }

    /* ---- the cards ------------------------------------------------------- */
    function head(heading, line) {
      if (ADM) return '';
      if (scopeBtn() && heading === t('Your team')) heading = t('Teams');   /* ELIWAH 13 Dec 2026: the CCO */      /* the admin page has its own head; the dates are dates() */
      return '<div class="hd' + (MY ? ' my' : '') + '"><p class="eyebrow">' + nm(WHO.name) + ' · ' + title(WHO.title) + '</p>' + (MY ? '' : swap()) + '<h1>' + heading + '</h1><button class="when" id="when" type="button" aria-expanded="' + menuOpen + '">' + svg('cal') + periodName() + '</button></div>' +
        (menuOpen ? '<div class="menu"><div class="chips">' + PERIODS.map(function (p) { return '<button class="chip" type="button" data-r="' + p[0] + '" aria-pressed="' + (period.key === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>' +
          /* build 190: "Custom dates" opens the glass calendar (openCal); the From / To boxes are gone */
          '</div>' : '') +
        '<p class="showing">' + (line ? line : MY ? t(sayDemo(B) ? 'Showing {dates} · your own activity · demo figures' : 'Showing {dates} · your own activity', { dates: '<b>' + rangeText() + '</b>' }) : t(B.demo ? 'Showing {dates} · your team only · demo figures' : scopeBtn() ? 'Showing {dates}' : B.everyTeam ? 'Showing {dates} · every team' : 'Showing {dates} · your team only', { dates: '<b>' + rangeText() + '</b>' })) + '</p>' + scopeBtn();
    }
    /* ELIWAH 13 Dec 2026 (his word: the CCO sees "all the sales and all the managers' activity ... and of course can
       filter"): above the teams, one button says whose activity the page shows and opens the choice, as the admin's
       Analysis does (js/mm/admin-analysis.js "Whose activity?"). Every figure, list and file follows the choice. */
    function chosenTeam() { return B.chosen && B.teams ? B.teams.filter(function (x) { return x.id === B.chosen; })[0] || null : null; }
    function scopeBtn() {
      if (MY || ADM || !B.teams || B.teams.length < 2) return '';
      return '<button class="adm-scope pulse-scope" type="button" data-scope="1"><span>' + (chosenTeam() ? nm(chosenTeam().name) : t('Every team')) + '</span><i aria-hidden="true"></i></button>';
    }
    function openScope() {
      var row = function (id, name, sub) {
        var on = (B.chosen || '') === id;
        return '<button class="row" type="button" data-scope-set="' + esc(id) + '" aria-pressed="' + on + '"><span class="nm">' + nm(name) + (on ? ' <b class="adm-tag">' + t('Shown now') + '</b>' : '') + '</span><span class="sub">' + sub + '</span></button>';
      };
      showSheet('<div><h3>' + t('Whose activity?') + '</h3><p class="role">' + t('What is chosen here is what every figure, list and file shows.') + '</p></div><div class="rows">' +
        row('', t('Every team'), t('A company active with two teams counts once')) +
        B.teams.map(function (x) { return row(x.id, x.name, x.manager ? t('Manager: {name}', { name: nm(x.manager) }) : t('No manager yet')); }).join('') + '</div>');
    }
    function setScope(id) {
      /* the page is read again for that team; the dates and the tab he was on come with him */
      try { sessionStorage.setItem('eli.pulse.keep', JSON.stringify({ period: period, tab: look.tab })); } catch (e) { /* not kept */ }
      closeSheet();
      location.href = 'manager.html' + (id ? '?team=' + encodeURIComponent(id) : '') + '#' + look.tab;
    }
    /* the way across to the sales app, on every tab: he is a seller too */
    function swap() { return '<a class="swap" href="projects.html">' + svg('send') + t('Quick Offer') + '</a>'; }
    function vs(now, was, base) {
      if (was === null || was === undefined) return '';
      var d = now - was, n = Math.abs(d);
      if (base === 'normal') return d === 0 ? t('the same as a normal day') : d > 0 ? t('{n} more than a normal day', { n: n }) : t('{n} fewer than a normal day', { n: n });
      if (base === 'lastweek') return d === 0 ? t('the same as last week by this day') : d > 0 ? t('{n} more than last week by this day', { n: n }) : t('{n} fewer than last week by this day', { n: n });
      return d === 0 ? t('the same as the time before') : d > 0 ? t('{n} more than the time before', { n: n }) : t('{n} fewer than the time before', { n: n });
    }
    /* build 146, A SALES AGENT'S BIG NUMBER IS HIS SPECIAL REQUESTS (audit of 2026-10-10, item 6; his settled rule:
       special requests, with broadcasts beside them). It read "offers", the two added together. The line under
       the name now says the broadcasts; the bar still shows both, special first. */
    function personRow(p) {
      var unit = 100 / A.maxOffers, sub;
      if (!p.n.offers) sub = '<span class="idle">' + t('No offers yet') + '</span>';
      else if (A.single) sub = count(p.n.broadcast, 'broadcast') + (p.last ? ' · ' + t('last {time}', { time: when(p.last) }) : '');
      else sub = count(p.n.broadcast, 'broadcast') + ' · ' + count(p.companies, 'company') + (p.n.value ? ' · ' + money(p.n.value) : '');
      /* an agent the admin has switched off keeps his rows with his last team, and the row says so */
      if (p.off) sub = t('Switched off') + ' · ' + sub;
      if (!MY && p.ho) sub += ' · ' + t('{n} sent by you', { n: p.ho });
      return '<button class="row" type="button" data-m="' + p.id + '"><span class="nm">' + esc(p.name) + '</span><span class="val">' + p.n.special + '<small>' + t(p.n.special === 1 ? 'Special request' : 'Special requests') + '</small></span>' +
        '<span class="sub">' + sub + '</span><span class="mini"><i style="width:' + (p.n.special * unit).toFixed(1) + '%"></i><i style="width:' + (p.n.broadcast * unit).toFixed(1) + '%"></i><u></u></span></button>';
    }
    /* ONE DAY: the gauge is the TEAM.
       build 144, WHO DID EFFECTIVE WORK (Muhanad, 2026-10-15: the first thing should be "the special requests the
       meetings happened the orientations the workshops because you need to know the activity", and the
       broadcasts already have their card). Until now the dial split the team into "sent a special request",
       "broadcast only" and "nothing sent yet", which the Broadcasts card says again by name further down. A
       dial of the four kinds of work would have said again what the four tiles under it say, and the
       requests would have filled it every day (19 of 22 on a full team). His choice on the mock (look B):
       each sales agent sits ONCE, at the best thing he did that day: met a client (a meeting, a reservation
       or a contract), visited a company (an orientation or a workshop), took requests only, or no effective
       work yet. Broadcasts are left to their card. The figure in the middle stays the special requests (the
       headline agreed in round 5). A tap on a number names the people in it, then says what it counts. */
    /* build 145, THE EXPLANATION IS HIS (Muhanad, 2026-10-21: "make this is the explination show when the user hover"),
       word for word; shown on hover on a laptop and on a tap on a phone, with the names on a line under it. The
       first says "today", so on another single day (Yesterday, a date chosen) it says "that day". */
    var STEPS = [['client', t('Met a client'), t('Met a client: he had a meeting, a reservation or a contract today. He was in front of a buyer.'), t('Met a client: he had a meeting, a reservation or a contract that day. He was in front of a buyer.')],
      ['visit', t('Visited a company'), t('Visited a company: he went to a brokerage for an orientation or a workshop, but met no client.')],
      ['desk', t('Requests only'), t('Requests only: he answered brokers\' requests, but made no visit and met no client.')],
      ['never', t('No effective work yet'), t('No effective work yet: none of the above. He sent only broadcasts, or nothing.')]];
    function bestStep(p) {
      var mine = A.list.filter(function (e) { return e.m === p.id || e.m2 === p.id; }), has = function (ks) { return mine.some(function (e) { return ks.indexOf(e.k) !== -1; }); };
      return has(['meeting', 'reservation', 'contract']) ? 'client' : has(['orientation', 'workshop']) ? 'visit' : p.n.special ? 'desk' : 'never';
    }
    function cardHeroDay() {
      var by = { client: [], visit: [], desk: [], never: [] };
      A.crew.forEach(function (p) { by[bestStep(p)].push(p.name); });
      var segs = STEPS.map(function (s) { var who = by[s[0]]; return { k: s[0], n: who.length, label: s[1], tip: (s[3] && period.to !== 0 ? s[3] : s[2]) + (who.length ? '\n' + who.join(AR ? '، ' : ', ') : '') }; });
      var n = '<b>' + A.normal + '</b>';
      /* build 146: one is "1 special request" (audit item 7) */
      var one = A.normal === 1;
      var line = A.normal === null ? '' : '<p class="eff">' + (period.to === 0 ? t(one ? 'A normal day by {time}: {n} special request' : 'A normal day by {time}: {n} special requests', { time: hhmm(NOW), n: n }) : t(one ? 'A normal full day: {n} special request' : 'A normal full day: {n} special requests', { n: n })) + ' · <b>' + vs(A.tot.special, A.normal, 'normal') + '</b></p>';
      return '<section class="card"><h2>' + (scopeBtn() ? t('Teams') : t('Your team')) + ' <em>' + periodName() + ' · ' + count(OWN, 'salesperson') + '</em></h2>' + gauge(segs, A.tot.special, t('special requests')) + line + '</section>';
    }
    /* A WEEK OR MORE: the gauge is the COMPANIES, with how each count moved since the day before these dates. */
    function cardHeroBook() {
      var segs = ORDER.map(function (k) { return { k: k, n: count4[k], label: STATE[k], delta: A.delta ? A.delta[k] : 0, tip: STATE_TEXT[k] }; });
      return '<section class="card"><h2>' + t('Brokerage health') + ' <em>' + t('as of today') + ' · ' + count(book.length, 'company') + '</em></h2>' + gauge(segs, count4.active, t('active of {n}', { n: book.length })) +
        '<p class="eff">' + t('Your team worked with {x} companies', { x: '<b>' + t('{a} of {b}', { a: A.reached, b: book.length }) + '</b>' }) + ' · ' + t('{n} effective', { n: '<b>' + A.effective + '</b>' }) +
        (A.delta ? ' · ' + t('changes since {date}', { date: fmt(period.from + 1) }) : '') + '</p></section>';
    }
    function tiles() {
      var n = A.tot, beside = t('{x} beside them', { x: count(n.broadcast, 'broadcast') }), list;
      /* build 145: the reservations in these dates recorded with no meeting behind them */
      var bare = A.list.filter(function (e) { return e.k === 'reservation' && e.nm; }).length, noMeet = bare ? t('{n} without a meeting', { n: bare }) : '';
      /* build 139, A DAY HAS SIX TILES (Muhanad, 2026-10-10, "Yes, add them", on a picture): Orientations and
         Workshops joined the four. An orientation or a workshop recorded today had no place on Today's
         Home, so the manager who had just entered one could not open it, and could not remove it ("I was
         not able to do it"): it showed only under Team, or after the dates were set to a week. */
      /* build 145 (Muhanad, 2026-10-21, "Yes"): a day's Special requests tile no longer says "n broadcasts beside
         them". Broadcasts have their own card on Today since build 136. */
      if (A.single && !MY) list = [['offers', t('Special requests'), n.special, ''], ['asked', t('Companies asked'), A.asked.length, ''],
        ['orientation', t('Orientations'), n.orientation, ''], ['workshop', t('Workshops'), n.workshop, ''], ['meeting', t('Meetings'), n.meeting, ''],
        ['deals', t('Reservations and contracts'), n.reservation + n.contract, [n.reservation + n.contract ? count(n.reservation, 'reservation') + ' · ' + count(n.contract, 'contract') : '', noMeet, n.cancel ? count(n.cancel, 'cancellation') : '', n.value ? t('{v} contracted', { v: money(n.value) }) : ''].filter(Boolean).join(' · ')]];
      /* a week or more: the six tiles follow the work (Muhanad, 2026-10-06): an orientation gets a company
         asking, a workshop gets an asking company to a meeting, then reservations and contracts */
      else list = [['orientation', t('Orientations'), n.orientation, n.orientation ? t('{n} led to a request', { n: A.led.orientation }) : ''],
        ['offers', t('Special requests'), n.special, A.prev ? vs(n.special, A.prev.special, A.prevBase) : beside],
        ['workshop', t('Workshops'), n.workshop, n.workshop ? t('{n} led to a meeting', { n: A.led.workshop }) : ''],
        ['meeting', t('Meetings'), n.meeting, n.meeting ? t('1 for every {n} requests', { n: Math.max(1, Math.round(n.special / n.meeting)) }) : ''],
        ['reservation', t('Reservations'), n.reservation, [noMeet, n.cancel ? t('{n} cancelled in these dates', { n: n.cancel }) : t('none cancelled')].filter(Boolean).join(' · ')],
        ['contract', t('Contracts'), n.contract, n.value ? t('{v} total sales', { v: money(n.value) }) : '']];
      return '<div class="stats">' + list.map(function (x) { return '<button class="stat" type="button" data-s="' + x[0] + '">' + num(x[2]) + '<span>' + x[1] + '</span>' + (x[3] ? '<small>' + x[3] + '</small>' : '') + '</button>'; }).join('') + '</div>';
    }
    /* build 136, WHO STILL OWES HIS BROADCASTS (Muhanad, 2026-10-10). His rule is at least three broadcasts a
       day from every sales agent. "Nothing sent yet" named only a person who had sent nothing AT ALL: an
       agent with special requests and no broadcast, or one broadcast of three, was on no list, and the
       manager "need to see it in order to audit and tell them to send". His words for the look: "we can
       have the dots, and the number ... and maybe something that highlights who is not sending ... we do
       not want to make a lot of numbers, letters". So this card takes that card's place on a single day:
       every sales agent he leads, one dot for each broadcast the target asks for (lit for each one sent
       that day) and ONE number, the least first. A zero is the highlight. A person who has sent no offer
       at all keeps the "No offers yet" mark the old card gave him. One broadcast is one offer, however
       many times it was sent (the store counts it so). The target is the settings file's
       (CONFIG.salesDay); with none, the old card stands. */
    function cardDuty() {
      var goal = ADM ? 0 : Number(((typeof CONFIG !== 'undefined' && CONFIG.salesDay) || {}).broadcasts) || 0;
      if (!goal || goal > 6) return cardIdle();
      var list = A.crew.slice().sort(function (a, b) { return a.n.broadcast - b.n.broadcast || a.n.offers - b.n.offers || a.name.localeCompare(b.name); });
      var tip = t('The daily target is at least {b} offers sent as a general broadcast to your broker groups. An offer sent again to more chats still counts as one.', { b: goal });
      return '<section class="card duty-card"><h2>' + t('Broadcasts') + ' <em><button class="why" type="button" aria-expanded="false">' + periodName() + ' · ' + t('{n} each', { n: goal }) + '</button><span class="why-tip" role="note">' + esc(tip) + '</span></em></h2>' +
        (list.length ? '<div class="rows">' + list.map(function (p) {
          var n = p.n.broadcast, dots = '', i;
          for (i = 0; i < goal; i++) dots += '<i' + (i < n ? ' class="on"' : '') + '></i>';
          return '<button class="row duty-row' + (n ? '' : ' none') + '" type="button" data-m="' + p.id + '" aria-label="' + esc(p.name + ': ' + count(n, 'broadcast')) + '"><span class="who"><span class="nm">' + esc(p.name) + '</span>' +
            (p.n.offers ? '' : '<span class="idle">' + t('No offers yet') + '</span>') + '</span><span class="dots" aria-hidden="true">' + dots + '</span><span class="val">' + n + '</span></button>';
        }).join('') + '</div>' : noTeam(true)) + weekLine() + '</section>';
    }
    /* THE WEEK (Muhanad, 2026-10-11; mocked first: Main Marks Handoff\The week card mock (2026-10-11),
       https://claude.ai/artifact/SDANcZfnSxj88Xg5zHDrY7). A manager had to set custom dates and count rows
       to know where each sales agent stood in the week. This card does the counting: one line for each
       sales agent, the week's broadcasts as dots and the week's orientations as squares, one number each.
       HIS ANSWERS ("yes to all five", and "C with the line"):
         - the week runs Saturday to Friday (until Round 1 it ended on Thursday: see WEEK_DAYS);
         - the orientation target is one number for every agent (CONFIG.salesWeek.orientations);
         - every visit counts toward it, and the colour of its square says which DOOR it knocked on:
           the company as it stood when the agent walked in. New door = it had never sent the team a
           request; gone quiet = it had, but not in the 14 days before; already asking = it asked in
           those 14 days (the same line followed() draws for "was already asking");
         - a green ring = a request followed within 7 business days (his rule, followed());
         - the card lives on the TEAM tab, and Home carries one line at the foot of the day's
           Broadcasts card that opens it. Home stays short.
       The week shown is the week of the LAST day of the dates chosen, so "Today" is this week so far
       and a day of last week brings last week back. With no target in the settings there is no card:
       a target is never made up here. */
    /* ROUND 1 (Muhanad, 24 Dec 2026: "Friday is off, but the sales should work on Fridays. It's just sending requests to
       increase the interaction"): the week has seven days and a sales agent owes 21 broadcasts, as his own page says. Visits
       stay off on Friday; one that was recorded on a Friday is still shown. */
    var WEEK_DAYS = 7;
    var DAY = AR ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var DOOR = { fresh: t('New door'), quiet: STATE.quiet, asking: t('Already asking') }, DOORS = ['fresh', 'quiet', 'asking'];
    function weekGoals() {
      var c = typeof CONFIG !== 'undefined' ? CONFIG : {}, b = Number((c.salesDay || {}).broadcasts) || 0, o = Number((c.salesWeek || {}).orientations) || 0;
      return !ADM && b && b <= 6 && o && o <= 20 ? { day: b, week: b * WEEK_DAYS, visits: o } : null;
    }
    function doorOf(v) {
      var was = book[v.c].reqsT.filter(function (e) { return e.d > v.d; });
      var b4 = was.length ? was[was.length - 1].d : book[v.c].bf;
      return b4 === null || b4 === undefined ? 'fresh' : b4 - v.d < 14 ? 'asking' : 'quiet';
    }
    function week() {
      var G = weekGoals(); if (!G || MY || !A.crew.length) return null;
      var sat = period.to, days = [], i;
      while (B.dateOf(sat).getDay() !== 6) sat++;
      for (i = 0; i < WEEK_DAYS; i++) days.push(sat - i);                       /* Saturday first; a day still to come is below zero */
      var inW = function (e) { return !e.wait && e.d <= sat && e.d > sat - WEEK_DAYS; };
      var rows = events.filter(inW), seen = {}, team = { bc: 0, visits: 0, fresh: 0, quiet: 0, asking: 0, led: 0 };
      var people = A.crew.map(function (p) {
        var bc = days.map(function (d) { return rows.filter(function (e) { return e.m === p.id && e.k === 'offer' && e.c === null && e.d === d; }).length; });
        var visits = rows.filter(function (e) { return e.k === 'orientation' && (e.m === p.id || e.m2 === p.id); }).sort(newest).map(function (e) { return { e: e, door: doorOf(e), f: followed(e) }; });
        var o = { id: p.id, name: p.name, bc: bc, sent: bc.reduce(function (a, n) { return a + n; }, 0), visits: visits, fresh: 0, quiet: 0, asking: 0, led: 0 };
        visits.forEach(function (x) {
          o[x.door]++; if (x.f.ok) o.led++;
          /* a visit two of them made is one visit of the team */
          if (!seen[x.e.id]) { seen[x.e.id] = 1; team.visits++; team[x.door]++; if (x.f.ok) team.led++; }
        });
        team.bc += o.sent;
        return o;
      }).sort(function (a, b) { return a.sent - b.sent || a.visits.length - b.visits.length || a.name.localeCompare(b.name); });
      return { goals: G, days: days, gone: days.filter(function (d) { return d >= 0; }).length, range: fmt(sat) + ' – ' + fmt(sat - WEEK_DAYS + 1), people: people, team: team, goal: G.week * people.length };
    }
    function weekDots(n, goal, later) { var s = '', r; for (r = goal; r >= 1; r--) s += '<i' + (later ? ' class="later"' : n >= r ? ' class="on"' : '') + '></i>'; return s; }
    function weekPips(p, G) {
      var v = p.visits.slice().sort(function (a, b) { return DOORS.indexOf(a.door) - DOORS.indexOf(b.door) || (b.f.ok ? 1 : 0) - (a.f.ok ? 1 : 0); });
      var slots = Math.max(G.visits, v.length), s = '', i;
      for (i = 0; i < slots; i++) s += '<i' + (v[i] ? ' class="' + v[i].door + (v[i].f.ok ? ' led' : '') + '"' : '') + '></i>';
      return '<span class="wk-pp" aria-hidden="true" style="grid-template-columns:repeat(' + Math.min(6, Math.ceil(slots / 2)) + ',7px)">' + s + '</span>';
    }
    function cardWeek() {
      var W = week(); if (!W) return '';
      var G = W.goals, T = W.team, done = W.gone === WEEK_DAYS;
      var tip = t('The week runs Saturday to Friday. Round dots are broadcasts, sent every day, Friday too: a column for each day, a dot for each of the {b} the day asks for. Squares are orientations, against {o} a week. Friday is off for visits.', { b: G.day, o: G.visits });
      /* one of a thing takes its singular ("1 orientation"); each wording is its own line so the Arabic check finds it */
      var sent = { a: '<b>' + T.bc + '</b>', b: W.goal }, seen = { c: '<b>' + T.visits + '</b>', d: '<b>' + T.asking + '</b>' };
      var line = (done ? t('{a} of {b} broadcasts.', sent) : T.bc === 1 ? t('{a} broadcast so far.', sent) : t('{a} broadcasts so far.', sent)) + ' ' +
        (T.visits === 1 ? t('{c} orientation, {d} at companies already asking.', seen) : t('{c} orientations, {d} at companies already asking.', seen));
      var key = function (k, label, text) { return '<button class="why" type="button" aria-expanded="false"><i class="' + k + '"></i><span>' + label + '</span></button><span class="why-tip" role="note">' + esc(text) + '</span>'; };
      return '<section class="card wk-card" id="wk"><h2>' + t('The week') + ' <em><button class="why" type="button" aria-expanded="false">' + W.range + ' · ' + t('day {a} of {b}', { a: W.gone, b: WEEK_DAYS }) + '</button><span class="why-tip" role="note">' + esc(tip) + '</span></em></h2>' +
        '<p class="note">' + line + '</p>' +
        '<div class="wk-head" aria-hidden="true"><span></span><span>' + t('Broadcasts') + ' · ' + G.week + '</span><span>' + t('Orientations') + ' · ' + G.visits + '</span></div>' +
        '<div class="rows">' + W.people.map(function (p) {
          return '<button class="row wk-row" type="button" data-wk="' + p.id + '" aria-label="' + esc(p.name + ': ' + count(p.sent, 'broadcast') + (AR ? '، ' : ', ') + count(p.visits.length, 'orientation')) + '"><span class="nm">' + esc(p.name) + '</span>' +
            '<span class="wk-m"><span class="wk-bc" aria-hidden="true" style="grid-template-rows:repeat(' + G.day + ',5px)">' + p.bc.map(function (n, i) { return weekDots(n, G.day, W.days[i] < 0); }).join('') + '</span><b' + (p.sent ? '' : ' class="zero"') + '>' + p.sent + '</b></span>' +
            '<span class="wk-m">' + weekPips(p, G) + '<b' + (p.visits.length ? '' : ' class="zero"') + '>' + p.visits.length + '</b></span></button>';
        }).join('') + '</div>' +
        '<div class="wk-keys">' + key('fresh', DOOR.fresh, t('New door: the company had never sent your team a request before this visit.')) + key('quiet', DOOR.quiet, t('Gone quiet: the company had asked before, but not in the 14 days before this visit.')) +
          key('asking', DOOR.asking, t('Already asking: the company sent your team a request in the 14 days before this visit.')) + key('led', t('A request followed'), t('A request followed: the company sent a request within 7 business days of the visit.')) + '</div></section>';
    }
    /* the one line on Home: the team's broadcasts in the week against the week's target, and the way to the card */
    function weekLine() {
      var W = week(); if (!W) return '';
      return '<button class="go wk-go" type="button" data-tab="team"><span>' + t('The week') + '</span><b>' + t('{a} of {b}', { a: W.team.bc, b: W.goal }) + '</b></button>';
    }
    /* a name on the card opens that sales agent's week: the broadcasts day by day, then every visit, its door and what followed */
    function openWeek(id) {
      var W = week(), p = W && W.people.filter(function (x) { return x.id === id; })[0]; if (!p) return;
      var G = W.goals;
      showSheet('<div><h3>' + esc(p.name) + '</h3><p class="role">' + t('The week') + ' · ' + W.range + '</p></div>' +
        '<p class="sec">' + t('Broadcasts') + ' · ' + t('{a} of {b}', { a: p.sent, b: G.week }) + '</p>' +
        '<div class="wk-days">' + p.bc.map(function (n, i) { var later = W.days[i] < 0; return '<div><span class="wk-col" aria-hidden="true">' + weekDots(n, G.day, later) + '</span><b' + (later ? ' class="later"' : n ? '' : ' class="zero"') + '>' + (later ? '·' : n) + '</b><small>' + DAY[B.dateOf(W.days[i]).getDay()] + '</small></div>'; }).join('') + '</div>' +
        '<p class="sec">' + t('Orientations') + ' · ' + t('{a} of {b}', { a: p.visits.length, b: G.visits }) + (p.led ? ' · ' + t('{n} led to a request', { n: p.led }) : '') + '</p>' +
        kv(DOORS.map(function (k) { return [p[k], '<i class="wk-pip ' + k + '"></i>' + DOOR[k]]; })) +
        (p.visits.length ? '<div class="rows">' + p.visits.map(function (x) {
          var e = x.e;
          return '<button class="row wk-vis" type="button" data-c="' + e.c + '"><i class="wk-pip ' + x.door + (x.f.ok ? ' led' : '') + '"></i><span class="nm">' + esc(book[e.c].name) + '</span><span class="val d">' + DAY[B.dateOf(e.d).getDay()] + '<small>' + hhmm(e.t) + '</small></span>' +
            '<span class="sub">' + (x.door === 'asking' ? DOOR.asking : DOOR[x.door] + ' · ' + (x.f.ok ? '<b class="ok">' + x.f.text + '</b>' : x.f.text)) + '</span></button>';
        }).join('') + '</div>' : '<p class="note">' + t('No orientation this week.') + '</p>'));
    }
    function cardIdle() {
      var idle = A.crew.filter(function (p) { return !p.n.offers; });
      return '<section class="card"><h2>' + t('Nothing sent yet') + ' <em>' + t('{a} of {b}', { a: idle.length, b: OWN }) + '</em></h2>' + (idle.length ? '<div class="rows">' + idle.map(personRow).join('') + '</div>' : '<p class="note">' + t('Everyone has sent an offer.') + '</p>') + '</section>';
    }

    function changeRow(c) { return '<button class="row" type="button" data-c="' + c.id + '"><span class="nm">' + esc(c.name) + '</span><span class="val">' + A.byC[c.id].special + '<small>' + t('Requests') + '</small></span><span class="sub">' + pill(c.was) + '<span class="to"></span>' + pill(c.state, true) + '</span></button>'; }
    /* THE COMPANIES DECK (build 118; Muhanad: Home "straightly shows the gone quiet companies ... allow the
       user to swipe this card and then it shows him the active, the effective, the inactive"). One card,
       one ranked list per state; swipe it, or tap a name on top. Each list is the top five with the way
       to the whole list. The slide he is on is remembered while he moves about the page. */
    var DECK = [['quiet', STATE.quiet], ['active', STATE.active], ['effective', t('Effective')], ['inactive', STATE.inactive], ['changed', t('Changed')]];
    function deckSlides() { return DECK.filter(function (d) { return d[0] !== 'changed'; }); }      /* build 119: what changed is the Movement card */
    function cardDeck() {
      var S = deckSlides();
      if (look.deck >= S.length) look.deck = 0;
      /* build 220: for the admin the first list shown is one that holds a company */
      if (ADM && !companyMatches(S[look.deck][0]).length) S.some(function (d, i) { if (!companyMatches(d[0]).length) return false; look.deck = i; return true; });
      return '<section class="card"><h2>' + (MY ? t('My companies') : t('Your companies, ranked')) + ' <em>' + t('swipe, or tap a list') + '</em></h2>' +
        '<div class="chips slide" id="deckTabs">' + S.map(function (d, i) { return '<button class="chip" type="button" data-dk="deck" data-d="' + i + '" aria-pressed="' + (i === look.deck) + '">' + d[1] + ' ' + companyMatches(d[0]).length + '</button>'; }).join('') + '</div>' +
        /* a salesperson's lists are short and uneven (2 gone quiet, 9 active): the strip follows the one on
           screen, and "the whole list" is offered only when there is more than the five shown */
        '<div class="deck' + (MY ? ' fit' : '') + '" id="deck">' + S.map(function (d) {
          var list = companyMatches(d[0]);
          return '<div class="dslide">' + (list.length ? rankHead(d[0]) + '<div class="rows">' + list.slice(0, 5).map(rankRow(d[0])).join('') + '</div>' + (MY && list.length <= 5 ? '' : '<button class="go" type="button" data-go="' + d[0] + '"><span>' + t('See the whole list') + '</span><b>' + list.length + '</b></button>') : '<p class="note">' + t('No company here in these dates.') + '</p>') + '</div>';
        }).join('') + '</div>' +
        '<div class="dots" id="deckDots" aria-hidden="true">' + S.map(function (d, i) { return '<i class="' + (i === look.deck ? 'on' : '') + '"></i>'; }).join('') + '</div></section>';
    }
    /* which slide is showing: the one whose start is nearest the strip's scroll position (works mirrored too) */
    function deckAt(k) {
      var first = k.firstElementChild.offsetLeft, best = 0, gap = 1e9;
      [].forEach.call(k.children, function (s, i) { var g = Math.abs(s.offsetLeft - first - k.scrollLeft); if (g < gap) { gap = g; best = i; } });
      return best;
    }
    /* key: 'deck' (the ranked lists) or 'mv' (Movement); the strip, its chips and its dots are key, keyTabs, keyDots */
    function deckMark(key, i) {
      /* Movement: leaving one of its three lists closes the line that was open there (Muhanad, 2026-10-11) */
      if (key === 'mv' && look.mv !== i) mvShut();
      look[key] = i;
      [].forEach.call($(key + 'Tabs').children, function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
      [].forEach.call($(key + 'Dots').children, function (b, n) { b.className = n === i ? 'on' : ''; });
      /* build 143: THE CHOSEN NAME SHOWS WHOLE (Muhanad, 2026-10-12, with a picture of "Inactive" chosen and cut
         off at the card's edge: "when selected the whole work should show"). The row of names moves only as
         far as it takes to bring the chosen one inside the card, and not at all when it is already there. */
      var tabs = $(key + 'Tabs'), chip = tabs.children[i], a, c;
      if (chip && tabs.scrollBy) {
        a = tabs.getBoundingClientRect(); c = chip.getBoundingClientRect();
        if (c.right > a.right - 16) tabs.scrollBy({ left: c.right - a.right + 16, behavior: 'smooth' });
        else if (c.left < a.left + 16) tabs.scrollBy({ left: c.left - a.left - 16, behavior: 'smooth' });
      }
      /* Movement's lists differ a lot in length: the strip is as tall as the one on screen, not the tallest */
      /* 2026-10-11: and the lists that are NOT on screen are cut to that height too. They stood behind it at
         their full length, so the card scrolled down into nothing ("I can scroll on the card and there is
         nothing there"). */
      /* build 145, ONE HEIGHT FOR THE CARD, WHICHEVER LIST IS ON SCREEN (Muhanad, 2026-10-21, on tapping "Not moving":
         "there is a weired change in the cards size"). The strip took the height of the list on screen, so the
         card shrank from five lines to two and every card under it jumped (on a laptop, a gap opened beside the
         card next to it). Now it is as tall as the tallest of its lists as they stand; a shorter list leaves
         room under it, and nothing scrolls inside the card (the 2026-10-11 fix stays). An opened line makes its
         list the tallest, and the card grows with it; closed, it comes back. */
      if ((key === 'mv' || MY) && $(key).children[i]) {
        var strip = $(key), h = 0;
        strip.style.height = '';
        [].forEach.call(strip.children, function (s) { s.style.maxHeight = ''; });
        [].forEach.call(strip.children, function (s) { h = Math.max(h, s.offsetHeight); });
        strip.style.height = h + 'px';
        [].forEach.call(strip.children, function (s) { s.style.maxHeight = h + 'px'; });
      }
    }
    function deckTo(key, i, smooth) {
      var k = $(key);
      if (!k || !k.children[i]) return;
      k.scrollTo({ left: k.children[i].offsetLeft - k.firstElementChild.offsetLeft, behavior: smooth ? 'smooth' : 'auto' });
      deckMark(key, i);
    }
    function deckInit(key) {
      var k = $(key), timer;
      if (!k || !k.children.length) return;
      deckTo(key, look[key], false);
      k.addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(function () { if ($(key) === k) deckMark(key, deckAt(k)); }, 90); });
      /* the strip is cut to the height of the list on screen (css: .deck), so it is measured again when the
         letters arrive, as the company list is */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if ($(key) === k) deckMark(key, look[key]); });
    }
    /* a turned phone or a resized window: the strip takes the height of its list again */
    function deckFit() { ['deck', 'mv'].forEach(function (key) { if ($(key) && $(key).children.length) deckMark(key, look[key]); }); }
    /* ---- THREE THINGS HE MET ON THE MOVEMENT CARD (Muhanad, 2026-10-11) ------------------------------
       "when a user opens another tab the old one should be closed": ONE LINE IS OPEN AT A TIME (Started
       asking, Came back, ...). Opening one closes the other, and so does moving to another of the three
       lists. The line he tapped stays where his finger is: the one that closed above it would otherwise
       pull it up and off the screen. And only the Movement card is drawn again, not the page: the dial
       must not sweep again because a line was opened. */
    function mvShut() {
      var k = $('mv'); look.grp = {};
      if (!k) return;
      [].forEach.call(k.querySelectorAll('.mv-list'), function (n) { n.parentNode.removeChild(n); });
      [].forEach.call(k.querySelectorAll('.mv-grp[aria-expanded="true"]'), function (b) { b.setAttribute('aria-expanded', 'false'); });
    }
    function drawMovement(g, top) {
      var old = $('mv') && $('mv').closest('section'), box, card, b;
      if (!old) { draw(true); return; }
      box = document.createElement('div'); box.innerHTML = cardMovement(); card = box.firstChild;
      card.style.setProperty('--i', old.style.getPropertyValue('--i'));
      $('scr').className = 'scr';                                  /* a card put in afterwards must not rise again */
      old.parentNode.replaceChild(card, old);
      deckInit('mv');
      b = g && document.querySelector('#mv [data-g="' + g + '"]');
      if (b) window.scrollBy(0, b.getBoundingClientRect().top - top);
    }
    function openGroup(b) {
      var g = b.dataset.g, was = !!look.grp[g], top = b.getBoundingClientRect().top;
      look.grp = {}; look.grp[g] = !was;
      drawMovement(g, top);
    }
    /* A ROW OF CHIPS THAT SLIDES KEEPS THE CHOSEN ONE IN SIGHT. He chose a chip far along the Companies row
       and the page came back "starting with All": the row had been drawn again from its start. */
    function chipSeen(row) {
      var on = row.querySelector('[aria-pressed="true"]'), a, b;
      if (!on || row.scrollWidth <= row.clientWidth + 1) return;
      a = on.getBoundingClientRect(); b = row.getBoundingClientRect();
      if (a.left < b.left + 12 || a.right > b.right - 12) row.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
    }
    function cardTeamShort() {
      var top = A.people.filter(function (p) { return !A.single || p.n.offers; }).slice(0, 3);
      return '<section class="card"><h2>' + (A.single ? t('Most active') : t('Your sales agents')) + ' <em>' + t('tap a name') + '</em></h2>' + (top.length ? '<div class="rows">' + top.map(personRow).join('') + '</div>' : '') + '<button class="go' + (top.length ? '' : ' first') + '" type="button" data-tab="team"><span>' + t('See all sales agents') + '</span><b>' + A.people.length + '</b></button></section>';
    }
    function cardTeam() { return '<section class="card"><h2>' + t('Your sales agents') + ' <em>' + t('tap a name') + '</em></h2>' + (A.people.length ? '<div class="rows">' + A.people.map(personRow).join('') + '</div>' : noTeam(true)) +
      /* build 230 */ (A.people.length > 1 ? '<button class="btn ghost cmp230" type="button" data-cmp="">' + t('Compare sales agents') + '</button>' : '') + '</section>'; }
    /* build 135, on the store: a manager the admin has not yet set as a team's manager is handed no
       team by the database. The page says so plainly, and says who puts it right. */
    function noTeam(bare) {
      if (MY || ADM || B.leads !== 0) return '';
      var words = '<p class="note">' + t('Your account is not set as the manager of a team yet, so there is no team activity to show. Ask the admin to set you as a team’s manager.') + '</p>';
      return bare ? words : '<section class="card wide"><h2>' + t('No team yet') + '</h2>' + words + '</section>';
    }
    function cardSalesByCompany() {
      if (!A.salesByC.length) return '';
      return '<section class="card"><h2>' + t('Sales by company') + ' <em>' + periodName() + '</em></h2><div class="rows">' + A.salesByC.slice(0, 5).map(function (x) { return '<button class="row" type="button" data-c="' + x.c.id + '"><span class="nm">' + esc(x.c.name) + '</span><span class="val">' + mil(x.v) + '<small>' + t('EGP M') + '</small></span><span class="sub">' + count(x.n, 'contract') + '</span></button>'; }).join('') + '</div></section>';
    }
    function noMeetCount() { return book.filter(function (c) { return c.noMeet; }).length; }
    /* ---- ELIWAH 13 Dec 2026, his word: DIRECT CLIENTS (offers locked to a client, not a brokerage: his name and the CRM
       ID), and the COMPANIES THE SALES AGENTS ADDED (sent to the admin from an offer: "one of the positive activities that
       shows the sales is opening new brokerage channels"). Both on the agent's page and the manager's, with a report. */
    function addedState(x) { return x.state === 'waiting' ? t('Waiting for the admin') : x.state === 'approved' ? t('Approved') : x.state === 'joined' ? t('Same as {name}', { name: x.into }) : t('Switched off'); }
    function directRow(e) {
      return '<div class="row flat"><span class="nm">' + nm(e.cl.name) + (e.cl.crm ? ' <small>' + t('CRM {id}', { id: '<bdi>' + esc(e.cl.crm) + '</bdi>' }) + '</small>' : '') + mgChip(e) + '</span>' +
        '<span class="val">' + (e.v ? mil(e.v) + '<small>' + t('EGP M') + '</small>' : '') + '</span>' +
        '<span class="sub">' + [e.u ? nm(prod(e.p) + ' ' + e.u) : nm(prod(e.p)), MY ? '' : nm(TEAM[e.m].name), when(e)].filter(Boolean).join(' · ') + '</span></div>';
    }
    function addedRow(x) {
      return '<div class="row flat"><span class="nm">' + nm(x.name) + '</span><span class="val"><small>' + esc(addedState(x)) + '</small></span>' +
        '<span class="sub">' + (MY ? '' : nm(TEAM[x.m] ? TEAM[x.m].name : '') + ' · ') + fmt(x.d) + '</span></div>';
    }
    function cardDirect() {
      var l = A.direct;
      return '<section class="card"><h2>' + t('Direct clients') + ' <em>' + periodName() + '</em></h2>' +
        (l.length ? '<p class="note">' + count(l.length, 'client') + '</p><div class="rows">' + l.slice(0, 5).map(directRow).join('') + '</div>' +
          (l.length > 5 ? '<button class="go" type="button" data-go="direct"><span>' + t('See all direct clients') + '</span><b>' + l.length + '</b></button>' : '') + dlBtn('direct', t('Direct clients report'))
          : '<p class="note">' + (MY ? t('No offer to a direct client in these dates. When you send an offer, swipe to “Direct client”.') : t('No offer to a direct client in these dates.')) + '</p>') + '</section>';
    }
    function openExtra(key) {
      var l = key === 'direct' ? A.direct : A.added;
      showSheet('<div><h3>' + (key === 'direct' ? t('Direct clients') : MY ? t('Companies you added') : t('Added by your team')) + '</h3><p class="role">' + periodName() + ' · ' + l.length + '</p></div>' +
        (key === 'added' ? '<p class="note">' + t('Brokerage companies sent to the admin from an offer. The request counted as usual; the admin approves the name.') + '</p>' : '') +
        (l.length ? '<div class="rows">' + l.map(key === 'direct' ? directRow : addedRow).join('') + '</div>' + dlBtn(key, key === 'direct' ? t('Direct clients report') : t('Added companies report')) : '<p class="note">' + t('Nothing in these dates.') + '</p>'));
    }
    function cardLook() {
      return '<section class="card"><h2>' + t('Worth a look') + ' <em>' + t('as of today') + '</em></h2><div>' +
        [['effective', t('Effective · brought a meeting'), A.effective], ['quiet', t('Gone quiet'), count4.quiet], ['nomeet', t('Many requests, no meeting'), noMeetCount()], ['never', t('Never asked'), count4.never], ['fresh', t('New in these dates'), A.fresh.length], ['added', t('Added by your team'), A.added.length]].map(function (g, i) { return '<button class="go' + (i ? '' : ' first') + '" type="button" data-go="' + g[0] + '"><span>' + g[1] + '</span><b>' + g[2] + '</b></button>'; }).join('') + '</div></section>';
    }
    function fate(e) { return e.k === 'cancel' ? ' · ' + WHYL[e.why] : e.k !== 'reservation' ? '' : e.end === 'cancel' ? ' · ' + t('later cancelled, {date}', { date: fmt(e.endD) }) : e.end === 'contract' ? ' · ' + t('became a contract') : ' · ' + t('still open'); }
    function dealRow(e) {
      var inner = '<span class="nm">' + KIND[e.k] + ' · ' + nm(prod(e.p) + ' ' + e.u) + corrPill(e, MY) + '</span><span class="val">' + mil(e.v) + '<small>' + t('EGP M') + '</small></span><span class="sub">' + nm(book[e.c].name) + ' · ' + people(e) + ' · ' + when(e) + fate(e) + '</span>' + meetFlag(e);
      /* build 136: the manager opens a deal to its own sheet; on a sales agent's page it stays a plain row */
      return MY ? '<div class="row flat' + (e.k === 'cancel' ? ' gone' : '') + '">' + inner + '</div>'
                : '<button class="row' + (e.k === 'cancel' ? ' gone' : '') + '" type="button" data-e="' + esc(e.id) + '">' + inner + '</button>';
    }
    function more(n) { return '<p class="note">' + t('{n} more in the download.', { n: n }) + '</p>'; }
    function cardDeals() { return '<section class="card wide last"><h2>' + t('Reservations, contracts, cancellations') + ' <em>' + A.deals.length + '</em></h2>' + (A.deals.length ? '<div class="rows">' + (ADM ? A.deals : A.deals.slice(0, 5)).map(dealRow).join('') + '</div>' + (!ADM && A.deals.length > 5 ? more(A.deals.length - 5) : '') : '<p class="note">' + t('None recorded in these dates.') + '</p>') + '</section>'; }
    function cardFeed() { var l = A.list.slice().sort(newest).slice(0, 7); return '<section class="card"><h2>' + t('Latest activity') + ' <em>' + t('newest first') + '</em></h2>' + (l.length ? feed(l, true) : '<p class="note">' + t('No activity in these dates.') + '</p>') + '</section>'; }
    /* EVERY COMPANY LIST IS A RANKING TABLE (build 118; Muhanad: "who's the first one, the second one").
       What it is ranked by follows the list: meetings for Effective; requests over the 12 weeks for Gone
       quiet and Inactive (they have none lately, that is the point); requests in the dates otherwise. */
    function metric(f) {
      if (f === 'effective') return { get: function (c) { return A.byC[c.id].meeting; }, lab: t('Meetings') };
      if (f === 'quiet' || f === 'inactive') return { get: function (c) { return c.total; }, lab: t('Requests in all') };
      return { get: function (c) { return A.byC[c.id].special; }, lab: t('Requests') };
    }
    function companyMatches(f, q) {
      var m = metric(f);
      /* build 139: the search finds a company as the Record form does (MM.nameFind, js/auth.js): two
         letters bring the names that begin with them, not every name that holds them somewhere */
      var found = MM.nameFind(book, q, function (c) { return c.name; }), keep = null;
      if (found) { keep = {}; found.forEach(function (x) { keep[x.item.id] = 1; }); }
      return book.filter(function (c) {
        if (keep && !keep[c.id]) return false;
        return f === 'all' || c.state === f || (f === 'effective' && A.byC[c.id].meeting > 0) || (f === 'nomeet' && c.noMeet) || (f === 'fresh' && A.fresh.indexOf(c) !== -1) || (f === 'changed' && A.changed.indexOf(c) !== -1);
      }).sort(function (a, b) { return m.get(b) - m.get(a) || b.total - a.total || a.name.localeCompare(b.name); });
    }
    function rankHead(f) { return '<div class="rkhead"><span>#</span><span>' + t('Company') + '</span><span>' + metric(f).lab + '</span></div>'; }
    function rankRow(f) {
      var m = metric(f), cols = f === 'quiet' || f === 'inactive' ? null : spanCols();
      return function (c, i) {
        var sub = f === 'changed' && c.was ? pill(c.was) + '<span class="to"></span>' + pill(c.state, true) : pill(c.state, true) + ' · ' + ago(c);
        return '<button class="row rk" type="button" data-c="' + c.id + '"><span class="no">' + (i + 1) + '</span><span class="nm">' + esc(c.name) + '</span><span class="val">' + m.get(c) + '</span>' + strip(c, cols) + '<span class="sub">' + sub + '</span></button>';
      };
    }
    /* build 137, THE LIST OPENS ON ITS FIRST SIX AND SCROLLS INSIDE ITSELF (Muhanad, 2026-10-10: "the user
       can scroll all the 78 companies this is not the best we can make it like the payment plan card to
       show top 6 and then he can scroll inside it because when we recive the final companies sheet it
       will be about 2000 company"). The box ends exactly where the seventh row starts (listFit, once it
       is on screen), as the payment schedule ends where Year 4 starts, and the line under it says how
       many more there are. With two thousand names the rows are also drawn a part at a time, as he
       scrolls: a phone should not build two thousand rows on every letter typed in the search. The
       search and the chips still look through every company, drawn or not. */
    var LIST_FIRST = 6, LIST_PART = 40, listRows = [];
    function companyList() {
      var list = listRows = companyMatches(look.filter, look.query), more = list.length - LIST_FIRST;
      /* build 146: "76 shown" stood over the six lines the card shows (the rest scroll); it is how many companies the list holds */
      return '<h2>' + t('History with your team') + ' <em>' + count(list.length, 'company') + '</em></h2>' +
        (list.length ? rankHead(look.filter) + '<div class="rows' + (more > 0 ? ' inbox" tabindex="0" role="region" aria-label="' + esc(t('Companies')) : '') + '" id="cbox">' + list.slice(0, LIST_PART).map(rankRow(look.filter)).join('') + '</div>' +
            (more > 0 ? '<p class="inbox-hint">' + t('{n} more · scroll the list', { n: more }) + '</p>' : '')
          : '<p class="note">' + t('No company matches.') + '</p>');
    }
    function listFit() {
      var box = $('cbox'), r = box && box.classList.contains('inbox') ? box.children[LIST_FIRST] : null;
      if (!r) return;
      box.style.maxHeight = '';
      box.style.maxHeight = Math.round(r.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop) + 'px';
    }
    function listInit() {
      var box = $('cbox');
      if (!box || !box.classList.contains('inbox')) return;
      listFit();
      /* the letters arrive after the first look and change a row's height by a hair */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(listFit);
      box.addEventListener('scroll', function () {
        var from = box.children.length;
        if (from >= listRows.length || box.scrollTop + box.clientHeight < box.scrollHeight - 240) return;
        var row = rankRow(look.filter);
        box.insertAdjacentHTML('beforeend', listRows.slice(from, from + LIST_PART).map(function (c, i) { return row(c, from + i); }).join(''));
      });
    }

    /* ---- MOVEMENT (build 119) ---------------------------------------------
       Muhanad's idea: track the company that was not interacting and starts to, the active one that
       becomes effective, "and so on". The gauge's "+/-" is a NET: "Active -5" was 7 companies in and
       12 out, and it named neither. This card names them, with who in the team, and what the team
       did before the move. Each company is counted once, at the furthest step it reached.
       Like the gauge's change, it runs from the day before the dates to today. */
    function firstIn(c, k) { return c.ev.filter(function (e) { return e.k === k && e.d <= period.from; }).sort(function (a, b) { return b.d - a.d || a.t - b.t; })[0]; }
    /* the nearest visit of that kind on or before day d, no more than `reach` days earlier */
    function visitBefore(c, k, d, reach) { return c.ev.filter(function (e) { return e.k === k && e.d >= d && e.d - d <= reach; }).sort(function (a, b) { return a.d - b.d; })[0] || null; }
    function movement() {
      var G = {}, plus = [0, 0, 0, 0, 0];
      [['asked', t('Started asking')], ['back', t('Came back')], ['met', t('Brought a first meeting')], ['res', t('Reached a reservation')], ['con', t('Signed a contract')], ['nomeet', t('Asking, no meeting yet')],
        ['oriented', t('Orientation done, no request yet')], ['quiet', t('Went quiet')], ['inactive', t('Became inactive')]].forEach(function (x) { G[x[0]] = { key: x[0], label: x[1], rows: [] }; });
      book.forEach(function (c) {
        var l0 = stepAt(c, period.from + 1), l1 = c.step, e, i;
        c.l0 = l0;
        if (l1 > l0) plus[l1]++;
        if (l1 > l0 && l1 === 4) G.con.rows.push({ c: c, e: firstIn(c, 'contract') });
        else if (l1 > l0 && l1 === 3) G.res.rows.push({ c: c, e: firstIn(c, 'reservation'), meet: l0 < 2 ? firstIn(c, 'meeting') : null });
        else if (l1 > l0 && l1 === 2) G.met.rows.push({ c: c, e: firstIn(c, 'meeting') });
        else if (l1 > l0) G.asked.rows.push({ c: c, e: firstIn(c, 'offer') });
        else if ((c.was === 'quiet' || c.was === 'inactive') && c.state === 'active') {
          e = firstIn(c, 'offer'); i = c.reqs.indexOf(e);
          if (e && (i > 0 || c.bf !== null)) G.back.rows.push({ c: c, e: e, gap: (i > 0 ? c.reqs[i - 1].d : c.bf) - e.d });
        }
        if (c.was === 'active' && c.state === 'quiet') G.quiet.rows.push({ c: c });
        else if (c.state === 'inactive' && (c.was === 'active' || c.was === 'quiet')) G.inactive.rows.push({ c: c });
        if (c.noMeet) G.nomeet.rows.push({ c: c });
        if (c.state === 'never') { e = visitBefore(c, 'orientation', 0, SPAN); if (e) G.oriented.rows.push({ c: c, e: e }); }
      });
      var byName = function (a, b) { return a.c.name.localeCompare(b.c.name); };
      G.asked.rows.sort(function (a, b) { return A.byC[b.c.id].special - A.byC[a.c.id].special || byName(a, b); });
      G.back.rows.sort(function (a, b) { return b.gap - a.gap || byName(a, b); });
      G.met.rows.sort(function (a, b) { return a.e.d - b.e.d || byName(a, b); });
      [G.res, G.con].forEach(function (g) { g.rows.sort(function (a, b) { return b.e.v - a.e.v || byName(a, b); }); });
      G.nomeet.rows.sort(function (a, b) { return b.c.req30 - a.c.req30 || b.c.total - a.c.total || byName(a, b); });
      [G.quiet, G.inactive].forEach(function (g) { g.rows.sort(function (a, b) { return b.c.total - a.c.total || byName(a, b); }); });
      return { plus: plus, G: G, up: [G.asked, G.back, G.met, G.res, G.con], still: [G.nomeet, G.oriented], down: [G.quiet, G.inactive] };
    }
    function moveCount(list) { return list.reduce(function (a, g) { return a + g.rows.length; }, 0); }
    /* what the team did before the move, and what followed; or, where it matters, that nothing is recorded */
    function touchOf(c, kinds, d) { var v = null; kinds.forEach(function (k) { v = v || visitBefore(c, k, d, 45); }); return v; }
    function touchBox(c, kinds, d, none) {
      var v = touchOf(c, kinds, d), f;
      if (!v) return none ? '<span class="mv-touch none"><span>' + none + '</span></span>' : '';
      f = followed(v);
      return '<span class="mv-touch"><span><b>' + KIND[v.k] + '</b> ' + fmt(v.d) + ' · ' + esc(TEAM[v.m].name) + '</span><span class="res' + (f.ok ? ' ok' : '') + '">' + f.text + '</span></span>';
    }
    function moveRow(key) {
      return function (r) {
        var c = r.c, e = r.e, big, small, sub, box = '', who = function (x) { return esc(TEAM[x.m].name); };
        var path = pill(c.was) + '<span class="to"></span>' + pill(c.state, true) + '<br>', now = c.state !== 'active' ? ' · ' + pill(c.state, true) : '';
        var by = t('handled by {names}', { names: esc(handled(c)) });
        if (key === 'asked') { big = A.byC[c.id].special; small = t('Requests'); sub = path + t('First request {date}', { date: fmt(e.d) }) + ' · ' + who(e); box = touchBox(c, ['orientation'], e.d, t('No orientation recorded')); }
        else if (key === 'back') { big = A.byC[c.id].special; small = t('Requests'); sub = path + t('Back on {date} after {n}', { date: fmt(e.d), n: count(r.gap, 'day') }) + ' · ' + t('{name} took the request', { name: who(e) }); box = touchBox(c, ['orientation', 'workshop'], e.d, t('No orientation or workshop recorded')); }
        else if (key === 'met') { big = fmt(e.d); small = t('First meeting'); sub = who(e) + ' · ' + prod(e.p) + now; box = touchBox(c, ['workshop', 'orientation'], e.d, t('No workshop recorded')); }
        else if (key === 'res' || key === 'con') { big = mil(e.v); small = t('EGP M'); sub = nm(prod(e.p) + ' ' + e.u) + ' · ' + who(e) + ' · ' + fmt(e.d) + (r.meet ? ' · ' + t('first meeting {date}', { date: fmt(r.meet.d) }) : '') + now; box = r.meet ? touchBox(c, ['workshop'], r.meet.d) : ''; }
        else if (key === 'nomeet') { big = c.req30; small = t('Requests, 30 days'); sub = pill(c.state, true) + ' · ' + by; box = touchBox(c, ['workshop'], 0, t('No workshop recorded')); }
        else if (key === 'oriented') { big = e.d; small = t('Days since'); sub = pill('never') + ' · ' + t('no request to your team yet'); box = touchBox(c, ['orientation'], 0); }
        else { big = c.total; small = t('Requests in all'); sub = path + ago(c) + ' · ' + by; }
        return '<button class="row" type="button" data-c="' + c.id + '"><span class="nm">' + esc(c.name) + '</span><span class="val' + (key === 'met' ? ' d' : '') + '">' + big + '<small>' + small + '</small></span><span class="sub">' + sub + '</span>' + box + '</button>';
      };
    }
    /* one line per kind of move, with its names; a tap opens it to the companies */
    function moveGroup(g) {
      var on = !!look.grp[g.key], rows = g.rows, cut = !look.all[g.key] && rows.length > 5 ? rows.slice(0, 5) : rows;
      if (!rows.length) return '';
      return '<button class="mv-grp" type="button" data-g="' + g.key + '" aria-expanded="' + on + '"><span class="t">' + g.label + '</span><span class="n">' + rows.length + '</span><span class="names">' + rows.map(function (r) { return nm(r.c.name); }).join(AR ? '، ' : ', ') + '</span></button>' +
        (on ? '<div class="mv-list">' + cut.map(moveRow(g.key)).join('') + (cut.length < rows.length ? '<button class="mv-more" type="button" data-all="' + g.key + '">' + t('Show all {n}', { n: rows.length }) + '</button>' : '') + '</div>' : '');
    }
    function ladder() {
      var n = [0, 0, 0, 0, 0]; book.forEach(function (c) { n[c.step]++; });
      return '<div class="mv-ladder">' + STEP.map(function (st, i) {
        var p = A.move && A.move.plus[i];
        return '<button class="mv-step" type="button" data-step="' + i + '" style="--s:' + i + '" aria-label="' + esc(n[i] + ' · ' + st[1]) + '"><b data-n="' + n[i] + '">' + n[i] + '</b><u><bdi>' + (p ? '+' + p : '') + '</bdi></u><span>' + st[0] + '</span></button>';
      }).join('') + '</div><p class="mv-cap"><b>' + t('How far each of your {n} companies has ever got with your team.', { n: book.length }) + '</b> ' + t('Each company stands on one step, the highest it has reached.') + ' ' +
        (A.move ? t('{green} is how many climbed onto that step in these dates.', { green: '<span class="g">' + t('Green') + '</span>' }) + ' ' : '') + t('Tap a step for its companies.') + '</p>';
    }
    function cardMovement() {
      var M = A.move, S = M ? [[t('Moved up'), M.up], [t('Not moving'), M.still], [t('Moved down'), M.down]] : [];
      if (look.mv >= S.length) look.mv = 0;
      return '<section class="card"><h2>' + t('Movement') + ' <em>' + (M ? t('since {date}', { date: fmt(period.from + 1) }) : t('as of today')) + '</em></h2>' +
        (M ? '<p class="note">' + t('{a} moved up and {b} moved down. {c} not moving.', { a: '<b>' + count(moveCount(M.up), 'company') + '</b>', b: '<b>' + moveCount(M.down) + '</b>', c: moveCount(M.still) }) + '</p>' : '') + ladder() +
        (M ? '<div class="chips slide" id="mvTabs">' + S.map(function (x, i) { return '<button class="chip" type="button" data-dk="mv" data-d="' + i + '" aria-pressed="' + (i === look.mv) + '">' + x[0] + ' ' + moveCount(x[1]) + '</button>'; }).join('') + '</div>' +
          '<div class="deck mv" id="mv">' + S.map(function (x) { return '<div class="dslide">' + (moveCount(x[1]) ? x[1].map(moveGroup).join('') : '<p class="note">' + t('No company here in these dates.') + '</p>') + '</div>'; }).join('') + '</div>' +
          '<div class="dots" id="mvDots" aria-hidden="true">' + S.map(function (x, i) { return '<i class="' + (i === look.mv ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '') + '</section>';
    }
    /* a step of the ladder: what it means, who climbed onto it in the dates, who was already there */
    function openStep(i) {
      var st = STEP[i], rows = book.filter(function (c) { return c.step === i; }).sort(function (a, b) { return b.total - a.total || a.name.localeCompare(b.name); });
      var fresh = A.move ? rows.filter(function (c) { return c.step > c.l0; }) : [], rest = rows.filter(function (c) { return fresh.indexOf(c) === -1; });
      var line = function (c) { return '<button class="row" type="button" data-c="' + c.id + '"><span class="nm">' + esc(c.name) + '</span><span class="val">' + c.total + '<small>' + t('Requests in all') + '</small></span><span class="sub">' + pill(c.state, true) + (c.who12.length ? ' · ' + t('handled by {names}', { names: esc(handled(c)) }) : '') + '</span></button>'; };
      showSheet('<div><h3>' + st[1] + '</h3><p class="role">' + st[2] + ' ' + t('{a} of {b} companies stand here today.', { a: rows.length, b: book.length }) + '</p></div>' +
        (fresh.length ? '<p class="sec">' + t('Climbed onto this step in these dates') + ' · ' + fresh.length + '</p><div class="rows">' + fresh.map(line).join('') + '</div>' : '') +
        (rest.length ? '<p class="sec">' + (fresh.length ? t('Already here') : t('Here today')) + ' · ' + rest.length + '</p><div class="rows">' + rest.map(line).join('') + '</div>' : ''));
    }
    /* a company's own movement: when it first asked, went quiet, came back and who took that request,
       its meetings and deals, and every visit with what followed. Newest first. */
    function storyOf(c) {
      var S = [], i, gap, last = c.reqs.length ? c.reqs[c.reqs.length - 1].d : null, who = function (e) { return esc(TEAM[e.m].name); };
      var quiet = function (d) { S.push([d - 14, 'warn', t('Went quiet'), t('No request for 14 days')]); }, gone = function (d) { S.push([d - 28, 'neut', t('Became inactive'), t('No request for 28 days')]); };
      if (c.reqs.length) S.push([c.reqs[0].d, 'good', t('First request'), who(c.reqs[0])]);
      for (i = 1; i < c.reqs.length; i++) {
        gap = c.reqs[i - 1].d - c.reqs[i].d;
        if (gap < 14) continue;
        quiet(c.reqs[i - 1].d); if (gap >= 28) gone(c.reqs[i - 1].d);
        S.push([c.reqs[i].d, 'good', t('Asking again'), t('After {n}', { n: count(gap, 'day') }) + ' · ' + t('{name} took the request', { name: who(c.reqs[i]) })]);
      }
      if (last !== null && last >= 14) quiet(last);
      if (last !== null && last >= 28) gone(last);
      c.ev.forEach(function (e) {
        if (e.k === 'meeting') S.push([e.d, 'ink', KIND.meeting, who(e) + (e.p ? ' · ' + prod(e.p) : '')]);
        else if (e.k === 'reservation' || e.k === 'contract') S.push([e.d, 'ink', KIND[e.k] + ' · ' + nm(prod(e.p) + ' ' + e.u), who(e) + ' · ' + money(e.v)]);
        else if (e.k === 'cancel') S.push([e.d, 'ink', KIND.cancel + ' · ' + nm(e.u), who(e) + ' · ' + WHYL[e.why]]);
        else if (isVisit(e)) S.push([e.d + .5, 'acc', KIND[e.k], people(e) + ' · ' + followed(e).text]);
      });
      S.sort(function (a, b) { return a[0] - b[0]; });
      return S.length ? '<p class="sec">' + (MY ? t('How it moved with you') : t('How it moved with your team')) + ' · ' + t('newest first') + '</p><div class="story">' + S.map(function (x) { return '<div><time>' + fmt(Math.floor(x[0])) + '</time><i class="k-' + x[1] + '"></i><span>' + x[2] + '<small>' + x[3] + '</small></span></div>'; }).join('') + '</div>' : '';
    }
    function visitRow(x) {
      var e = x.e;
      /* build 136: a visit opens to its own sheet, which has the way on to the company's page */
      return '<button class="row" type="button" data-e="' + esc(e.id) + '"><span class="nm">' + esc(book[e.c].name) + corrPill(e) + '</span><span class="val d">' + when(e) + '</span><span class="sub">' + people(e) + '</span><span class="mv-out' + (x.f.ok ? ' ok' : '') + '">' + x.f.text + '</span></button>';
    }

    /* ---- A SALESPERSON'S PAGE (build 121; mocked first, round 1 of 2026-10-06) ----------------
       Muhanad: the salesperson's side "must collect the data accurately and match the manager view",
       with a tab of his own activity: his total sales, the companies that interacted with him, and
       the details he entered. So: My sales (the figure, the time before, what is reserved and not
       signed, the path from request to contract), the manager's six tiles on his own rows, his
       companies as the same swipe deck, and what he entered. An offer is never entered: it is counted
       when it is sent. */
    /* build 143, THE TEAM'S SALES OPEN THE TEAM TAB (Muhanad, 2026-10-12: "in the team tap no need for the above
       overview saying the team toghther ( offer sent, meetings,deals ) as this info is already in the home page
       we can instead han an animation that shows the total team sales").
       The first drawing (the figure counting up over a line of shares) he refused: "no it should be an animation
       like the team pulse animation". Of three looks on a mock he took the first, in green (2026-10-12): the
       Team Pulse half-dial (start.html, my.html) fills with each sales agent's share, the largest first, the
       orange heartbeat draws through it once and gives way to the figure; the first three are named under it.
       The drawing is CSS (css/manager.css, "build 143"); at rest, and for a person who asked for less motion,
       it is the finished dial with its figure.
       A DEAL SPLIT BETWEEN TWO SALES AGENTS IS HALF TO EACH HERE (his "yes", 2026-10-12, asked because the
       names added up to more than the team's figure: a sales agent's own sheet counts a split contract in
       full, as it always has). So the shares on this card add up to the figure in the dial. */
    function cardTeamSales() {
      var n = A.tot, path = 'M 20 116 A 100 100 0 0 1 220 116', half = Math.PI * 100, off = 0, tone = [1, .8, .62, .46, .34, .24], share = {};
      A.list.forEach(function (e) {
        if (e.k !== 'contract') return;
        if (e.m2 === undefined) share[e.m] = (share[e.m] || 0) + e.v;
        else { share[e.m] = (share[e.m] || 0) + e.v / 2; share[e.m2] = (share[e.m2] || 0) + e.v / 2; }
      });
      var who = A.folk.map(function (p) { return { name: p.name, v: share[p.id] || 0 }; }).filter(function (p) { return p.v > 0; }).sort(function (a, b) { return b.v - a.v; });
      var sum = who.reduce(function (a, p) { return a + p.v; }, 0) || 1;
      var arcs = who.map(function (p, i) {
        var len = half * p.v / sum;
        var a = '<path class="ts-arc" style="--k:' + i + '" d="' + path + '" stroke-opacity="' + (tone[i] || .2) + '" stroke-dasharray="' + Math.max(0, len - 4).toFixed(1) + ' ' + (half * 2).toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '"/>';
        off += len;
        return a;
      }).join('');
      return '<section class="card wide ts"><h2>' + t('Team sales') + ' <em>' + periodName() + '</em></h2>' +
        '<svg class="gauge ts-dial" viewBox="0 0 240 128" role="img" aria-label="' + esc(t('Team sales') + ' ' + money(n.value) + who.map(function (p) { return ', ' + p.name + ' ' + money(p.v); }).join('')) + '">' +
        '<path class="track" d="' + path + '"/>' + arcs +
        '<path class="ts-beat" pathLength="100" d="M 62 100 h 34 l 9 -26 l 13 44 l 11 -32 l 7 14 h 42"/>' +
        '<g class="ts-fig"><text x="120" y="98" text-anchor="middle" font-size="42" font-weight="800"><tspan data-n="' + mil(n.value) + '" data-dec="1" data-wait="1900">' + mil(n.value) + '</tspan>' + (AR ? '' : 'M') + '</text>' +
        '<text x="120" y="118" text-anchor="middle" font-size="11" opacity=".6">' + (AR ? t('million EGP') : 'EGP') + (n.contract ? ' · ' + count(n.contract, 'contract') : '') + '</text></g></svg>' +
        (who.length ? '<div class="ts-who">' + who.slice(0, 3).map(function (p, i) { return '<span><i style="--o:' + tone[i] + '"></i>' + esc(p.name.split(' ')[0]) + ' <b>' + money(p.v) + '</b></span>'; }).join('') + '</div>' : '') + '</section>';
    }
    function cardSales() {
      var n = A.tot, held = A.open.reduce(function (a, e) { return a + (e.m2 !== undefined ? e.v / 2 : e.v); }, 0), max = Math.max(n.special, 1);
      var bar = function (cls, label, v) { return '<div class="' + cls + '"><span>' + label + '</span><i style="--w:' + (v / max).toFixed(3) + '"></i><b>' + v + '</b></div>'; };
      var fig = '<span data-n="' + mil(n.value) + '" data-dec="1">' + mil(n.value) + '</span>';
      return '<section class="card"><h2>' + t('My sales') + ' <em>' + periodName() + '</em></h2>' +
        '<div class="sales"><b>' + (AR ? fig + ' <small>' + t('million EGP') + '</small>' : '<small>EGP</small>' + fig + 'M') + '</b>' +
        '<span>' + (n.contract ? t('{x} signed in these dates', { x: '<b>' + count(n.contract, 'contract') + '</b>' }) : t('No contract signed in these dates')) +
          (A.prev ? ' · ' + (A.prevBase === 'lastweek' ? t('last week by this day: {v}', { v: '<b>' + money(A.prev.value) + '</b>' }) : t('the time before: {v}', { v: '<b>' + money(A.prev.value) + '</b>' })) : '') + '</span>' +
        (A.open.length ? '<span>' + t('{v} reserved and not signed yet · {x} open today', { v: '<b>' + money(held) + '</b>', x: count(A.open.length, 'reservation') }) + '</span>' : '') + '</div>' +
        '<div class="fun" role="img" aria-label="' + esc(t('From request to contract')) + '">' + bar('f1', t('Special requests'), n.special) + bar('f2', t('Meetings'), n.meeting) + bar('f3', t('Reservations'), n.reservation) + bar('f4', t('Contracts'), n.contract) + '</div>' + dutyToday() + '</section>';
    }
    /* build 134, TODAY'S BROADCASTS AGAINST THE DAILY TARGET (Muhanad, 2026-10-09: "let us make the bodcast
       count available for the sales in the today view"). One quiet line UNDER his sales, never above them
       and never a 30-day total: his first look stays his own sales, and this is the one thing he owes
       today. Always today, whatever dates the page shows. One broadcast is one offer, however many times
       it was sent (the store counts it so). The target is the settings file's (CONFIG.salesDay); with
       none, there is no line. The words explain themselves on a tap, as "sent n times" does. */
    function dutyToday() {
      var goal = Number(((typeof CONFIG !== 'undefined' && CONFIG.salesDay) || {}).broadcasts) || 0;
      if (!MY || !goal) return '';
      var done = events.filter(function (e) { return e.k === 'offer' && e.c === null && e.d === 0 && e.m === ME; }).length, dots = '', i;
      for (i = 0; i < goal && goal <= 6; i++) dots += '<i' + (i < done ? ' class="on"' : '') + '></i>';
      var tip = t('The daily target is at least {b} offers sent as a general broadcast to your broker groups. An offer sent again to more chats still counts as one.', { b: goal });
      return '<div class="duty"><span>' + t('Today') + '</span><span class="dots" aria-hidden="true">' + dots + '</span>' +
        '<button class="why" type="button" aria-expanded="false">' + (done >= goal ? count(done, 'broadcast') : t('{a} of {b} broadcasts', { a: done, b: goal })) + '</button>' +
        '<span class="why-tip" role="note">' + esc(tip) + '</span></div>';
    }
    function fateOf(e) { return e.end === 'cancel' ? t('later cancelled, {date}', { date: fmt(e.endD) }) : e.end === 'contract' ? t('became a contract') : t('still open'); }
    /* the other name on a row of his: who also went, or who the deal is split with */
    function other(e) { return e.m2 === undefined ? null : TEAM[e.m === ME ? e.m2 : e.m].name; }
    function entryRow(e) {
      var o = other(e), withWho = !o ? '' : isVisit(e) ? t('went with {name}', { name: nm(o) }) : t('split with {name}', { name: nm(o) });
      var sub = isVisit(e) ? withWho : e.k === 'meeting' ? prod(e.p) + (e.on ? ' · ' + t('Online') : '') : unitText(e) + (withWho ? ' · ' + withWho : '');
      var out = isVisit(e) ? followed(e) : e.k === 'reservation' ? { ok: e.end === 'contract', text: fateOf(e) } : null;
      return '<button class="row" type="button" data-e="' + esc(e.id) + '"><span class="nm"><span class="k">' + KIND[e.k] + '</span> · ' + esc(book[e.c].name) + (B.removable(e) ? '<span class="new">' + t('new') + '</span>' : '') + corrPill(e) + '</span><span class="val d">' + when(e) + '</span>' +
        (sub ? '<span class="sub">' + sub + '</span>' : '') + (out ? '<span class="mv-out' + (out.ok ? ' ok' : '') + '">' + out.text + '</span>' : '') + '</button>';
    }
    function cardEntered() {
      var l = A.entered;
      return '<section class="card"><h2>' + t('What I entered') + ' <em>' + count(l.length, 'entry') + '</em></h2>' +
        (l.length ? '<div class="rows">' + l.slice(0, 5).map(entryRow).join('') + '</div>' + (l.length > 5 ? '<button class="go" type="button" data-go="entered"><span>' + t('See everything I entered') + '</span><b>' + l.length + '</b></button>' : '')
          : '<p class="note">' + t('Nothing entered in these dates. Use the plus button to record an orientation, a workshop, a meeting, a reservation or a contract.') + '</p>') + '</section>';
    }
    /* a salesperson has no Companies tab: a whole list opens in a sheet */
    function openMyList(key) {
      if (key === 'entered') return showSheet('<div><h3>' + t('What I entered') + '</h3><p class="role">' + rangeText() + ' · ' + A.entered.length + '</p></div><div class="rows">' + A.entered.map(entryRow).join('') + '</div>');
      var list = companyMatches(key);
      showSheet('<div><h3>' + (key === 'effective' ? t('Effective') : STATE[key]) + '</h3><p class="role">' + count(list.length, 'company') + ' · ' + t('as of today') + '</p></div>' + rankHead(key) + '<div class="rows">' + list.map(rankRow(key)).join('') + '</div>');
    }
    /* ---- AN ENTRY, OPENED BY THE MANAGER, AND REMOVED WITH A REASON (build 136) ---------------------
       Muhanad, 2026-10-09: a wrong entry is corrected by "the manger for his team nehal for every one ...
       contract can be corrected by nehal onle", and every change is read by the admin, the director and
       the CCO "to make sure there is no minpulation". Agreed with him on a mock (2026-10-10): a
       correction is the wrong entry REMOVED WITH A WRITTEN REASON and then recorded again the right way
       with the plus; the history keeps both lines. So every entry in the manager's lists opens to this
       sheet: what it is, whose it is, who entered it and when, and the way to remove it. The rule itself
       is the store's (mm_remove): this sheet only does not offer what the store would refuse. A contract
       has no button for him, and neither has a reservation that has since been signed or cancelled. */
    /* build 217 (Muhanad, 28 Nov 2026, "yes to all": the sales agent and the manager see a small mark on an entry the admin
       corrected). The pill is on the row; what changed is in the sheet the entry opens to, or under the pill on an offer. */
    function corrPill(e, own) {
      if (!e.corr || !e.corr.length) return '';
      var fresh = e.corr[0].f === 'added' && e.corr.length === 1, w = fresh ? t('Added') : t('Corrected');
      return ' <span class="pillg"' + (own ? ' role="button" tabindex="0" data-corr="' + esc(e.id) + '"' : '') + '>' + w + '</span>';
    }
    function corrBox(e) {
      if (!e.corr || !e.corr.length) return '';
      var last = e.corr[e.corr.length - 1], d = new Date(last.at), when = '';
      try { when = new Intl.DateTimeFormat(MM.isArabic ? 'ar-EG-u-nu-latn' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric' }).format(d); } catch (x) { when = ''; }
      return '<div class="corr"><p>' + t('Corrected by the admin') + (when ? ' · <bdi>' + esc(when) + '</bdi>' : '') + '</p>' + MM.corrected(e.corr).map(function (w) { return '<span>' + nm(w) + '</span>'; }).join('') + '</div>';
    }
    function openCorr(id) {
      var e = events.filter(function (x) { return x.id === id; })[0]; if (!e) return;
      showSheet('<div><h3>' + KIND[kindOf(e)] + (e.u ? ' · ' + nm(e.u) : '') + '</h3><p class="role">' + (book[e.c] ? nm(book[e.c].name) + ' · ' : '') + fmt(e.d) + '</p></div>' + corrBox(e));
    }
    function openTeamEntry(e) {
      var rows = [[t('Brokerage company'), nm(cname38(e))], [t('Date'), fmt(e.d) + ' ' + B.dateOf(e.d).getFullYear()]], at, act;
      if (e.pj && B.projectName && B.projectName(e.pj)) rows.push([t('Project'), nm(B.projectName(e.pj))]);
      if (e.u) rows.push([t('Unit'), nm(prod(e.p) + ' ' + e.u) + (e.area ? ' · ' + t('{n} m²', { n: e.area }) : '')]); else if (e.p) rows.push([t('Unit type'), prod(e.p)]);
      if (e.v) rows.push([e.k === 'contract' ? t('Contract price') : e.k === 'offer' ? t('Price') : t('Reservation price'), t('EGP {n}', { n: Math.round(e.v).toLocaleString('en-US') })]);
      if (e.k === 'contract') rows.push(planRow(e));                     /* build 141: the plan it was signed on */
      rows.push([isVisit(e) ? t('Who went') : t('Sales agent'), nm(TEAM[e.m].name)]);
      if (e.m2 !== undefined) rows.push([isVisit(e) ? t('Also went') : t('Split with'), nm(TEAM[e.m2].name)]);
      if (isVisit(e)) rows.push([t('What followed'), followed(e).text]);
      if (e.k === 'reservation') rows.push([t('Today'), fateOf(e)]);
      if (e.k === 'cancel') rows.push([t('Reason'), WHYL[e.why] || esc(e.why || '')]);
      rows = rows.concat(meetFacts(e));                                   /* build 145 */
      if (!ADM && !B.answer && e.k === 'offer' && e.c !== null && e.c !== undefined && !e.wait) rows.push([t('What came of it?'), cameText(e)]);
      if (e.by !== undefined && TEAM[e.by]) {
        at = e.at && agoOf(e.at.day) !== null ? ' · <bdi>' + fmt(agoOf(e.at.day)) + ' ' + hhmm(e.at.min) + '</bdi>' : '';
        rows.push([t('Entered by'), nm(TEAM[e.by].name) + at]);
      }
      if (!B.removeWhy) act = '';
      else if (!B.teams && gone243(e.m) && !(e.m2 !== undefined && e.m2 < OWN)) act = '<p class="note">' + t('This was done while {name} was in your team. Only the admin can correct it now.', { name: nm(TEAM[e.m].name) }) + '</p>';
      else if (e.k === 'contract') act = '<p class="note">' + t('Only the admin can remove a contract. If this one is wrong, tell the admin what to change.') + '</p>';
      else if (e.k === 'reservation' && e.end) act = '<p class="note">' + (e.end === 'contract' ? t('This reservation was signed. Its contract is removed first, and only the admin can do that.') : t('This reservation was cancelled. Remove the cancellation first.')) + '</p>';
      else act = undoForm38(e, t('A reason is required. To correct an entry, undo it, then record it again with the plus. The admin is told, and can bring it back.')).replace('class="btn"', e.k === 'offer' ? 'class="btn ghost"' : 'class="btn"');
      showSheet('<div><h3>' + KIND[kindOf(e)] + '</h3><p class="role">' + nm(cname38(e)) + ' · ' + fmt(e.d) + '</p></div><div class="facts">' + rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '</div>' + (ADM ? '' : cameBox(e) + noteBox(e)) + corrBox(e) +
        '<div class="form">' + act + (e.c === null || e.c === undefined ? '' : '<button class="btn ghost" type="button" data-c="' + e.c + '">' + t('Open the company’s page') + '</button>') + '</div>');
    }
    /* ELIWAH BUILD 38 (Muhanad, 21 Dec 2026; Main Marks 239): one form for everyone who may undo an entry, with a reason. The store keeps the
       entry and the reason in the history and the admin finds it waiting on her Home (mm_admin_undos). A contract stays the admin's alone. */
    function cname38(e) { return e.c === null || e.c === undefined || !book[e.c] ? t('General broadcast') : book[e.c].name; }
    function undoForm38(e, note) {
      return '<label class="fld">' + t('Why are you undoing it') + '<input id="rmWhy" type="text" maxlength="200" autocomplete="off"></label><p class="note bad" id="rErr" hidden></p>' +
        '<button class="btn" type="button" id="rmGo" data-id="' + esc(e.id) + '">' + t('Undo this entry') + '</button><p class="note">' + note + '</p>';
    }
    function myUndo38(e) {
      if (!B.removeWhy) return (B.removable(e) ? '<button class="btn ghost" type="button" data-rm="' + esc(e.id) + '">' + t('Remove this entry') + '</button>' : '') + '<p class="note">' + t('You can correct an entry on the day you made it. After that, your manager corrects it.') + '</p>';
      if (e.k === 'contract') return (B.removable(e) ? '<button class="btn ghost" type="button" data-rm="' + esc(e.id) + '">' + t('Remove this entry') + '</button>' : '') + '<p class="note">' + t('Only the admin can undo a contract. If this one is wrong, tell the admin what to change.') + '</p>';
      if (e.k === 'reservation' && e.end) return '<p class="note">' + (e.end === 'contract' ? t('This reservation was signed. Its contract is removed first, and only the admin can do that.') : t('This reservation was cancelled. Remove the cancellation first.')) + '</p>';
      return '<div class="form">' + undoForm38(e, t('A reason is required. The admin is told, and can bring it back.')).replace('class="btn"', e.k === 'offer' ? 'class="btn ghost"' : 'class="btn"') + '</div>';
    }
    function removeTeamEntry(id) {
      var e = events.filter(function (x) { return x.id === id; })[0], field = $('rmWhy'), btn = $('rmGo');
      var why = field ? field.value.replace(/\s+/g, ' ').trim() : '';
      var bad = function (msg) { var n = $('rErr'); if (n) { n.textContent = msg; n.hidden = false; } };
      if (!e || !btn || btn.disabled) return;
      if (why.length < 3) return bad(t('Write why it is being removed.'));
      var what = KIND[kindOf(e)] + ' · ' + cname38(e);
      btn.disabled = true; btn.classList.add('busy');
      B.removeWhy(id, why).then(function () {
        load(); refresh(); compute(); closeSheet(); draw(true);
        toast(t('Undone: {what}. The admin is told.', { what: what }));
      }, function (x) { if ($('rmGo')) { $('rmGo').disabled = false; $('rmGo').classList.remove('busy'); bad(notRemoved(x)); } });
    }
    /* the store's refusal of a removal, in words */
    function notRemoved(x) {
      var m = String((x && x.message) || '');
      if (m === 'offline') return t('No connection. This was not saved. Try again when you are online.');
      if (m === 'MM_NO_REASON') return t('Write why it is being removed.');
      if (m === 'MM_ADMIN_ONLY') return t('Only the admin can remove a contract. If this one is wrong, tell the admin what to change.');
      if (m === 'MM_RESERVATION_NOT_OPEN') return t('This reservation has been signed or cancelled since. Open the page again.');
      if (m === 'MM_UNIT_RESERVED') return t('The unit has been reserved again since, so this cancellation can no longer be removed.');
      if (m === 'MM_NO_SUCH_ENTRY') return t('This entry is no longer there. Open the page again.');
      if (m === 'MM_NOT_SIGNED_IN') return t('You are signed out. Sign in again.');
      return t('This could not be removed. Try again.');
    }
    /* ---- SENT BY YOU: an offer the manager sent for a sales agent (build 140) --------------------------
       Muhanad, 2026-10-10: "the sales manger might send an offer in rare cases for example the sales in
       the brokrage company was not able to get on hold of the sales so he reached ihis manger ... i think
       we could have it in a seperate place with allowing the manger to route this offer to a specific
       sales as he sent it on his behalf and of course this should be highlited in the audit history that
       the admin, director belong to him, and cco can see". Agreed on a mock the same day: he sends "normal
       way attavhing the company"; the offer waits here; he hands it to one of his own sales agents; "the
       manger can change it but he need to mention a reson and ofcourse it shows in the history".
       The card is on Home only while an offer is waiting (the names that need action). The place itself,
       with what was already handed over and to whom, opens from the card and from Team. The rule is the
       store's (mm_hand_over): this page only does not offer what the store would refuse. */
    function sentRow(e) {
      return '<button class="row" type="button" data-ho="' + esc(e.id) + '"><span class="nm">' + esc(book[e.c].name) + '</span>' +
        (e.wait ? '<span class="hand">' + t('Hand over') + '</span>' : '<span class="to"><small>' + t('For') + '</small>' + nm(TEAM[e.m].name) + '</span>') +
        '<span class="sub">' + (e.u ? nm(prod(e.p) + ' ' + e.u) : prod(e.p)) + (e.ch ? ' · ' + CH[e.ch] : '') + ' · <bdi>' + (e.d === 0 ? hhmm(e.t) : fmt(e.d)) + '</bdi></span></button>';
    }
    function cardSent() {
      if (MY || !B.handOver || !A.waiting.length) return '';
      var all = A.waiting.length + A.handed.length;
      return '<section class="card" id="sentCard"><h2>' + t('Sent by you') + ' <em>' + t('{n} to hand over', { n: A.waiting.length }) + '</em></h2><div class="rows">' + A.waiting.slice(0, 3).map(sentRow).join('') + '</div>' +
        (all > Math.min(3, A.waiting.length) ? '<button class="go" type="button" data-sent="1"><span>' + t('See all you sent') + '</span><b>' + all + '</b></button>' : '') + '</section>';
    }
    function cardSentLink() {
      if (MY || !B.handOver || !(A.waiting.length + A.handed.length)) return '';
      return '<section class="card"><button class="go first" type="button" data-sent="1"><span>' + t('Sent by you') + '</span><b>' + (A.waiting.length + A.handed.length) + '</b></button></section>';
    }
    function openSent() {
      var part = function (title, list) { return list.length ? '<p class="sec">' + title + ' <em>' + list.length + '</em></p><div class="rows">' + list.map(sentRow).join('') + '</div>' : ''; };
      showSheet('<div><h3>' + t('Sent by you') + '</h3><p class="role">' + t('Offers you sent for a sales agent') + '</p></div>' +
        (A.waiting.length + A.handed.length ? part(t('Waiting'), A.waiting) + part(t('Handed over'), A.handed) : '<p class="note">' + t('Nothing sent by you yet.') + '</p>') +
        '<p class="note">' + t('These offers are never counted as yours. Each one counts for the sales agent you hand it to.') + '</p>');
    }
    var hand = { id: null, to: -1 };
    function openHandOver(id) {
      var e = events.filter(function (x) { return x.id === id; })[0], list = '', i;
      if (!e || !B.handOver || !(e.wait || (e.ho && e.by === B.me))) return;
      hand = { id: id, to: -1 };
      var rows = [[t('Unit'), e.u ? nm(prod(e.p) + ' ' + e.u) + (e.area ? ' · ' + t('{n} m²', { n: e.area }) : '') : prod(e.p)], [t('Sent as'), CH[e.ch] || '']];
      if (!e.wait) rows.push([t('Handed to'), nm(TEAM[e.m].name)]);
      for (i = 0; i < OWN; i++) if ((e.wait || i !== e.m) && (!B.agentAt || B.agentAt(i))) list += '<button type="button" data-hp="' + i + '" aria-pressed="false">' + esc(TEAM[i].name) + '</button>';
      showSheet('<div><h3>' + (e.wait ? t('Whose offer was it?') : t('Change who it was for')) + '</h3><p class="role">' + nm(book[e.c].name) + ' · <bdi>' + fmt(e.d) + (e.d === 0 ? ' ' + hhmm(e.t) : '') + '</bdi></p></div>' +
        '<div class="facts">' + rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '</div>' +
        '<div class="form">' + (list ? '<div class="choose" role="group" aria-label="' + esc(t('Your sales agents')) + '">' + list + '</div>' : '<p class="note">' + t('You have no sales agent to hand it to.') + '</p>') +
        (e.wait ? '' : '<label class="fld">' + t('Why is it being changed') + '<input id="hoWhy" type="text" maxlength="200" autocomplete="off"></label>') +
        '<p class="note bad" id="rErr" hidden></p>' +
        '<button class="btn" type="button" id="hoGo" disabled>' + t('Hand over') + '</button>' +
        '<p class="note">' + (B.teams ? t('It becomes their special request, marked as sent by you. The admin sees this in the History.') : t('It becomes his special request, marked as sent by you. The admin, your director and the CCO see this in the History.')) + '</p></div>');
    }
    function pickHand(i) {
      if (!$('hoGo') || !TEAM[i]) return;
      hand.to = i;
      [].forEach.call(document.querySelectorAll('#sheet [data-hp]'), function (b) { b.setAttribute('aria-pressed', String(+b.dataset.hp === i)); });
      $('hoGo').disabled = false; $('hoGo').textContent = t('Hand over to {name}', { name: TEAM[i].name });
      if ($('rErr')) $('rErr').hidden = true;
    }
    function notHanded(x) {
      var m = String((x && x.message) || '');
      if (m === 'offline') return t('No connection. This was not saved. Try again when you are online.');
      if (m === 'MM_NO_REASON') return t('Write why it is being changed.');
      if (m === 'MM_NOT_YOUR_TEAM') return t('This sales agent is no longer in your team. Open the page again and choose another.');
      if (m === 'MM_NO_SUCH_ENTRY') return t('This offer is no longer there. Open the page again.');
      if (m === 'MM_NOT_SIGNED_IN') return t('You are signed out. Sign in again.');
      return t('This could not be handed over. Try again.');
    }
    function doHandOver() {
      var e = events.filter(function (x) { return x.id === hand.id; })[0], btn = $('hoGo');
      var why = $('hoWhy') ? $('hoWhy').value.replace(/\s+/g, ' ').trim() : '';
      var bad = function (msg) { var n = $('rErr'); if (n) { n.textContent = msg; n.hidden = false; } };
      if (!e || !btn || btn.disabled || hand.to < 0) return;
      if (!e.wait && why.length < 3) return bad(t('Write why it is being changed.'));
      var name = TEAM[hand.to].name;
      btn.disabled = true; btn.classList.add('busy');
      B.handOver(hand.id, hand.to, why).then(function () {
        load(); refresh(); compute(); closeSheet(); draw(true);
        toast(t('Handed over to {name}', { name: name }));
      }, function (x) { if ($('hoGo')) { $('hoGo').disabled = false; $('hoGo').classList.remove('busy'); bad(notHanded(x)); } });
    }
    /* ROUND 1 (24 Dec 2026): FROM A SENT OFFER TO WHAT CAME OF IT. The offer knows the company and the unit, so the agent says
       only what happened, and the form opens filled in. Once a meeting or a reservation with that company follows, it says so. */
    function cameOf(e) {
      /* the first month: on the manager's page, of the sales agent the offer belongs to, so both read the same answer; the company's own rows, sorted once (refresh) */
      return ((book[e.c] && book[e.c].ev) || events).filter(function (x) { return x.c === e.c && /^(meeting|reservation|contract)$/.test(x.k) && x.d <= e.d && (MY || x.m === e.m || x.m2 === e.m); }).sort(function (a, b) { return b.d - a.d || a.t - b.t; });   /* by the day: the store gives a meeting recorded later the time 12:00 */
    }
    function cameBox(e) {
      if (e.k !== 'offer' || e.c === null || e.c === undefined || e.wait || !(MY || (B.answer && e.m < OWN))) return '';
      var rec = !!B.add && !(B.pickable && !B.pickable(e.c)), got = cameOf(e), ans = !!B.answer && !got.length, on = ans && e.came === 'talking' && e.cameD < ASK_AGAIN, last = followedUp(e);
      if (!rec && !ans && !got.length) return '';
      var two = !ans ? '' : (on ? '' : ansBtn(e, 'talking')) + (e.came === 'nothing' ? '' : ansBtn(e, 'nothing')), deal = got.some(function (x) { return x.k !== 'meeting'; }), b = function (k, label, second) { return '<button class="btn' + (second ? ' ghost' : '') + '" type="button" data-came="' + k + '" data-of="' + esc(e.id) + '">' + label + '</button>'; };
      return '<p class="sec">' + t('What came of it?') + '</p><div class="form">' + (got.length ? '<div class="facts">' + got.slice(0, 3).map(function (x) { return '<div><span>' + KIND[x.k] + '</span><b>' + (x.u ? nm(x.u) + ' · ' : '') + fmt(x.d) + '</b></div>'; }).join('') + '</div>' : '') +
        (ans && e.came ? '<div class="facts"><div><span>' + CAME[e.came] + '</span><b>' + fmt(e.cameD) + '</b></div></div>' : '') +
        (got.length || !rec ? '' : b('meeting', t('They came to a meeting'))) + (deal || !rec ? '' : b('reservation', t('They reserved it'), true)) + (two ? '<div class="fm-two">' + two + '</div>' : '') + '</div>' +
        (!ans ? '' : '<p class="note bad" id="fmErr" hidden></p><p class="note">' + (e.came !== 'nothing' && last !== null && last < ASK_AGAIN ? t('The question comes back on {date}.', { date: fmt(last - ASK_AGAIN) }) : t('“Still talking” asks again in 7 days.')) + '</p>');
    }
    function recordFrom(id, k) {
      var e = events.filter(function (x) { return x.id === id; })[0], s, has; if (!e) return;
      if (MY) { myRec.kind = k; myRec.company = e.c; openMyRecord(); }
      else { recKind = k; openRecord(); if ($('rM')) $('rM').value = String(e.m); pickChoose(e.c); }
      if (k === 'meeting' && $('rJ') && e.pj) { $('rJ').value = e.pj; $('rJ').dispatchEvent(new Event('change', { bubbles: true })); }
      s = $('rP'); has = s && [].some.call(s.options, function (o) { return o.value === e.p; });
      if (k === 'meeting' && has) s.value = e.p;
      if (k === 'reservation' && $('rU') && e.u && !/,/.test(e.u)) { $('rU').value = e.u; checkUnit(); meetAsk(); }
    }
    function openEntry(id) {
      var e = events.filter(function (x) { return x.id === id; })[0]; if (!e) return;
      if (!MY) return openTeamEntry(e);
      var rows = [[t('Brokerage company'), nm(cname38(e))], [t('Date'), fmt(e.d) + ' ' + B.dateOf(e.d).getFullYear()]];
      if (e.pj && B.projectName && B.projectName(e.pj)) rows.push([t('Project'), nm(B.projectName(e.pj))]);
      if (e.u) rows.push([t('Unit'), nm(prod(e.p) + ' ' + e.u) + (e.area ? ' · ' + t('{n} m²', { n: e.area }) : '')]); else if (e.p) rows.push([t('Unit type'), prod(e.p)]);
      if (e.v) rows.push([e.k === 'contract' ? t('Contract price') : e.k === 'offer' ? t('Price') : t('Reservation price'), t('EGP {n}', { n: Math.round(e.v).toLocaleString('en-US') })]);
      if (e.k === 'contract') rows.push(planRow(e));                     /* build 141: the plan it was signed on */
      if (other(e)) rows.push([isVisit(e) ? t('Also went') : t('Split with'), nm(other(e))]);
      if (isVisit(e)) rows.push([t('What followed'), followed(e).text]);
      if (e.k === 'reservation') rows.push([t('Today'), fateOf(e)]);
      rows = rows.concat(meetFacts(e));                                   /* build 145 */
      showSheet('<div><h3>' + KIND[kindOf(e)] + '</h3><p class="role">' + nm(cname38(e)) + ' · ' + fmt(e.d) + '</p></div><div class="facts">' + rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '</div>' + cameBox(e) + noteBox(e) + corrBox(e) + myUndo38(e));
    }
    function removeEntry(id) {
      var e = events.filter(function (x) { return x.id === id; })[0]; if (!e) return;
      var what = KIND[e.k] + ' · ' + book[e.c].name;
      var gone = function (ok) {
        if (!ok) return;
        load(); refresh(); compute(); closeSheet(); draw(true);
        toast(t('Removed: {what}', { what: what }));
      };
      var out = B.remove(id);
      if (out && typeof out.then === 'function') { out.then(gone, function (err) { toast(refused(err, e.u || '', e.c, e.d)); }); return; }
      gone(out);
    }

    /* ---- a salesperson records (build 121) -------------------------------------------------------
       WHAT KEEPS IT ACCURATE. There is no "who": the entry carries the name of whoever is signed in.
       The company is picked, never typed, his recent ones first. A unit code is looked up as it is
       typed: its type, size and list price show, the price is filled in, and a code no unit has is
       refused. A contract is made from one of his open reservations, so unit and price are not typed
       twice. The same visit to the same company on the same day is refused, and so is a second
       reservation or contract on one unit. A unit shown as not available is a WARNING, not a refusal:
       this reservation may be the reason. A cancellation is not here: it is the manager's. */
    var myRec = { kind: 'orientation', company: -1 };
    var SAVE = { orientation: t('Save orientation'), workshop: t('Save workshop'), meeting: t('Save meeting'), reservation: t('Save reservation'), contract: t('Save contract') };
    /* ---- THE MEETING BEHIND A RESERVATION (build 145; Muhanad, 2026-10-21) ---------------------------------
       The meeting count is the step between the requests and the sales, and it was always short: a
       reservation was saved whether or not a meeting with that company was recorded. His answer: "yes the
       app should or a note can be filled and attached to it as maybe it was a zoom meting or a reservation
       done with no meeting that some time happens". Built as the mock he approved ("make this applied",
       https://claude.ai/artifact/D7ZTB13gbMwb8akgxZ7Gi1): when a reservation, or a contract on a unit with
       no reservation, is recorded at a company where no meeting by its sales agent (or the one he splits
       it with) is recorded in the 12 weeks up to its date, the form asks. "Yes, we met": the date, in
       person or online; the meeting is saved too. "No meeting": why, and a note ("Other" needs one).
       Nothing is saved until it is answered. The rule itself is the store's (mm_record: MM_MEETING_ASKED);
       this form only does not send what the store would refuse. The manager's Record form asks the same.
       An online meeting is a meeting: it counts as one everywhere and is marked online. Entries made
       before this build are left as they are. */
    var NOMEET = { direct: t('The client reserved directly'), broker: t('The broker handled it'), other: t('Other') };
    var MEET_DAYS = 83;                                /* the 12 weeks up to the entry's date, its own day included */
    function meetBox() {
      return '<div class="ask" id="rMeet" hidden><p class="q" id="rMeetQ"></p>' +
        '<div class="pick"><button type="button" data-met="yes" aria-pressed="false">' + t('Yes, we met') + '</button><button type="button" data-met="no" aria-pressed="false">' + t('No meeting') + '</button></div>' +
        '<div class="form" id="rMetY" hidden><div class="range"><label class="fld">' + t('Meeting date') + '<input type="date" id="rMd"></label>' + whereField('rMw') + '</div><p class="hint" id="rMetH"></p></div>' +
        '<div class="form" id="rMetN" hidden><div class="fld"><span>' + t('Why') + '</span><div class="chips">' + ['direct', 'broker', 'other'].map(function (w) { return '<button class="chip" type="button" data-nomeet="' + w + '" aria-pressed="false">' + NOMEET[w] + '</button>'; }).join('') + '</div></div>' +
        '<label class="fld">' + t('Note') + '<textarea id="rNote" rows="2" maxlength="300"></textarea></label><p class="hint">' + t('The note stays with the entry. “Other” needs a note.') + '</p></div></div>';
    }
    /* in person or online: on the box, and on a meeting recorded by itself */
    /* ELIWAH BUILD 19 (his ask, 12 Dec 2026): a meeting names its PROJECT first (several projects), then a unit type
       that project really has. The project must be chosen: a meeting is never filed under a project by default. */
    function manyProjects() { return !!(B.projects && B.projects.length > 1); }
    function typeOptions(id) {
      var p = (B.projects || []).filter(function (x) { return x.id === id; })[0];
      return choose() + (p ? p.products : B.products).map(function (x) { return '<option value="' + esc(x) + '">' + esc(prod(x)) + '</option>'; }).join('');
    }
    function meetProject() {
      if (!manyProjects()) return '';
      return '<label class="fld">' + t('Project') + '<select id="rJ"><option value="">' + t('Choose the project') + '</option>' + B.projects.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('') + '</select></label>';
    }
    function meetType() { return '<label class="fld">' + t('Unit type') + '<select id="rP"' + (manyProjects() ? ' disabled' : '') + '>' + (manyProjects() ? '<option value="">' + t('Choose the project first') + '</option>' : typeOptions(null)) + '</select></label>'; }
    document.addEventListener('change', function (ev) {
      var j = ev.target; if (!j || j.id !== 'rJ' || !$('rP')) return;
      $('rP').innerHTML = j.value ? typeOptions(j.value) : '<option value="">' + t('Choose the project first') + '</option>';
      $('rP').disabled = !j.value;
    });
    /* ROUND 1 (24 Dec 2026): nothing is chosen for the one who records. A list that says whose entry it is, or what it is,
       opens on "Choose", and Save says what is missing: a form saved in a hurry used to land on the first name of the list. */
    function choose() { return '<option value="?" selected disabled>' + t('Choose') + '</option>'; }
    function unpicked(id) { return !!$(id) && $(id).value === '?'; }
    function whereField(id) {
      return '<div class="fld"><span>' + t('Where') + '</span><div class="chips" id="' + id + '"><button class="chip" type="button" data-where="person" aria-pressed="true">' + t('In person') + '</button><button class="chip" type="button" data-where="online" aria-pressed="false">' + t('Online') + '</button></div></div>';
    }
    function online(id) { var b = $(id) && $(id).querySelector('[data-where="online"]'); return !!b && b.getAttribute('aria-pressed') === 'true'; }
    function pressOne(b) { [].forEach.call(b.parentNode.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); if ($('rErr')) $('rErr').hidden = true; }
    /* the meeting that stands behind an entry: one with that company by its sales agent or the one he splits
       it with, on its day or in the 12 weeks before, the latest. The rows of colleagues a sales agent is
       shown without names (m = -1) are not his. */
    function meetBehind(c, d, who) {
      var w = who.filter(function (m) { return m >= 0; }), best = null;
      all.forEach(function (e) { if (e.k === 'meeting' && e.c === c && e.d >= d && e.d <= d + MEET_DAYS && (w.indexOf(e.m) !== -1 || (e.m2 !== undefined && w.indexOf(e.m2) !== -1)) && (!best || e.d < best.d)) best = e; });
      return best;
    }
    function meetKind() { var k = MY ? myRec.kind : recKind; return k === 'reservation' || (k === 'contract' && $('rR') && !$('rR').value) ? k : ''; }
    /* show the question, or not, as the form stands: called whenever the company, the date, the sales agent,
       the split or the reservation changes */
    function meetAsk() {
      var box = $('rMeet'), k = meetKind(), c, d, m, s, show, md, lo, who;
      if (!box) return;
      c = $('rC') && $('rC').value !== '' ? +$('rC').value : -1;
      d = $('rD') && $('rD').value ? recAgo($('rD').value) : null;
      m = MY ? ME : $('rM') && !unpicked('rM') ? +$('rM').value : -1;
      s = $('rS') && $('rS').value !== '' ? +$('rS').value : -1;
      show = !!k && (MY || m >= 0) && c >= 0 && B.companies[c] !== undefined && d !== null && !meetBehind(c, d, [m, s]);
      box.hidden = !show;
      if (show) {
        $('rMeetQ').innerHTML = t('No meeting with {name} is recorded. Was there one?', { name: nm(B.companies[c]) }) + '<small>' + (k === 'contract' ? t('A contract usually follows a meeting.') : t('A reservation usually follows a meeting.')) + (MY ? ' ' + t('Your manager counts them.') : '') + '</small>';
        md = $('rMd'); lo = Math.min(W12, d + MEET_DAYS);
        md.min = iso(lo); md.max = iso(d);
        who = MY ? '' : TEAM[m] ? TEAM[m].name : '';
        $('rMetH').innerHTML = MY ? t('The meeting is saved too, under your name, on that date.') : t('The meeting is saved too, under {name}’s name, on that date.', { name: nm(who) });
      }
      saveLabel();
    }
    function meetYes() { var b = $('rMeet') && $('rMeet').querySelector('[data-met="yes"]'); return !!b && !$('rMeet').hidden && b.getAttribute('aria-pressed') === 'true'; }
    function saveLabel() {
      var k = MY ? myRec.kind : recKind, b = $('rSave');
      if (!b || !SAVE[k]) return;
      b.textContent = meetYes() ? (k === 'contract' ? t('Save contract and meeting') : t('Save reservation and meeting')) : SAVE[k];
    }
    function meetPick(b) {
      pressOne(b);
      $('rMetY').hidden = b.dataset.met !== 'yes';
      $('rMetN').hidden = b.dataset.met !== 'no';
      saveLabel();
    }
    /* the answer as the form holds it, onto the entry r; or the sentence that says what is missing */
    function meetOnto(r) {
      var box = $('rMeet'), yes, no, md, ago, why, note;
      meetAsk();
      if (!box || box.hidden) return '';
      yes = box.querySelector('[data-met="yes"]').getAttribute('aria-pressed') === 'true';
      no = box.querySelector('[data-met="no"]').getAttribute('aria-pressed') === 'true';
      if (!yes && !no) return t('Answer the question about the meeting first.');
      if (yes) {
        md = $('rMd').value ? B.fromIso($('rMd').value) : null;
        ago = md ? recAgo($('rMd').value) : null;
        if (!md || ago === null || ago !== B.agoOf(md)) return t('Choose the date of the meeting.');
        if (ago < B.agoOf(r.date) || ago > B.agoOf(r.date) + MEET_DAYS) return t('The meeting must be on or before this date, and no more than 12 weeks before it.');
        r.met = { date: md, on: online('rMw') };
        return '';
      }
      why = box.querySelector('[data-nomeet][aria-pressed="true"]');
      if (!why) return t('Choose why there was no meeting.');
      note = $('rNote').value.replace(/\s+/g, ' ').trim().slice(0, 300);
      if (why.dataset.nomeet === 'other' && !note) return t('Write a short note: “Other” needs one.');
      r.nm = why.dataset.nomeet; if (note) r.note = note;
      return '';
    }
    /* the quiet line on a reservation's or a contract's row: only when there was no meeting, or it was online */
    function meetFlag(e) {
      var m;
      if (e.k !== 'reservation' && e.k !== 'contract') return '';
      if (e.nm) return '<span class="mflag">' + t('No meeting') + ' · ' + NOMEET[e.nm] + (e.note ? ': “' + esc(e.note) + '”' : '') + '</span>';
      if (e.k === 'contract' && e.of) return '';
      m = meetBehind(e.c, e.d, [e.m, e.m2 === undefined ? -1 : e.m2]);
      return m && m.on ? '<span class="mflag ok">' + t('Online meeting · {date}', { date: fmt(m.d) }) + '</span>' : '';
    }
    /* the same, as two lines of an entry's sheet */
    function meetFacts(e) {
      if (e.k === 'meeting' && e.on !== undefined) return [[t('Where'), e.on ? t('Online') : t('In person')]];
      if (!e.nm) return [];
      return [[t('Meeting'), t('No meeting') + ' · ' + NOMEET[e.nm]]].concat(e.note ? [[t('Note'), esc(e.note)]] : []);
    }
    function recentCompanies() { var seen = {}, out = []; events.filter(function (e) { return e.k === 'offer' && e.c !== null; }).sort(newest).forEach(function (e) { if (!seen[e.c]) { seen[e.c] = 1; out.push(e.c); } }); return out.slice(0, 6); }
    /* build 138, THE COMPANY IS FOUND BY TYPING, on the sales agent's form and on the manager's. It was a
       drop-down of every company: 77 lines today, 2,001 with the final list (Muhanad, 2026-10-10), and a
       long list under a thumb is where the wrong company gets picked. Now he types a few letters and
       taps the name, as in "Who is this offer for?". Names that START with what he typed come first.
       Nothing is chosen until a name is tapped, or the whole name is typed exactly: a near match is
       never taken for him. The chosen company is kept in #rC, as the drop-down kept it, so the rest of
       the form reads it as before. `recent` (a sales agent's own) is offered before he types. */
    var PICK_MOST = 40;
    function companyField(chosen, recent) {
      var has = chosen >= 0 && B.companies[chosen] !== undefined;
      return '<div class="fld pick"><label for="rCq">' + t('Brokerage company') + '</label>' +
        '<input id="rCq" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-controls="rCl" aria-expanded="false" placeholder="' + esc(t('Type a company name')) + '" value="' + (has ? esc(B.companies[chosen]) : '') + '">' +
        '<input id="rC" type="hidden" value="' + (has ? chosen : '') + '" data-recent="' + (recent || []).join(',') + '" data-n="' + B.companies.filter(function (n, i) { return !B.pickable || B.pickable(i); }).length + '">' +
        '<div class="pick-list" id="rCl" role="listbox" hidden></div></div>';
    }
    function pickList() {
      var q = $('rCq'), box = $('rCl'), kept = $('rC');
      if (!q || !box || !kept) return;
      var want = q.value.trim().toLowerCase(), list, head = '', all = [];
      var ok = function (i) { return B.companies[i] !== undefined && (!B.pickable || B.pickable(i)); };
      /* the typed letters stand out in the name, as in "Who is this offer for?", so a name offered for
         letters inside it shows why (build 139) */
      var label = function (x) {
        var n = B.companies[x.item];
        if (x.at === undefined || n.toLowerCase().length !== n.length) return esc(n);
        return esc(n.slice(0, x.at)) + '<b>' + esc(n.slice(x.at, x.at + want.length)) + '</b>' + esc(n.slice(x.at + want.length));
      };
      if (!want) { list = (kept.dataset.recent || '').split(',').filter(Boolean).map(Number).filter(ok).map(function (i) { return { item: i }; }); head = list.length ? t('Your recent companies') : ''; }
      else {
        /* build 139: names that begin with it, then names with a word that begins with it; letters
           inside a word only from the third letter (MM.nameFind, js/auth.js) */
        B.companies.forEach(function (n, i) { if (ok(i)) all.push(i); });
        list = MM.nameFind(all, want, function (i) { return B.companies[i]; });
      }
      box.innerHTML = (head ? '<p class="pick-h">' + head + '</p>' : '') +
        list.slice(0, PICK_MOST).map(function (x) { return '<button class="pick-o" type="button" role="option" data-pc="' + x.item + '">' + label(x) + '</button>'; }).join('') +
        (want && !list.length ? '<p class="pick-none">' + t('No company matches.') + '</p>' : '') +
        (list.length > PICK_MOST ? '<p class="pick-none">' + t('{n} more. Type more letters.', { n: list.length - PICK_MOST }) + '</p>' : '');
      box.hidden = !box.innerHTML;
      box.scrollTop = 0;
      q.setAttribute('aria-expanded', String(!box.hidden));
    }
    function pickShut() { var box = $('rCl'); if (box) { box.hidden = true; box.innerHTML = ''; } if ($('rCq')) $('rCq').setAttribute('aria-expanded', 'false'); }
    function pickChoose(i) {
      if (!$('rC') || B.companies[i] === undefined) return;
      $('rC').value = i; $('rCq').value = B.companies[i];
      pickShut();
      if ($('rErr')) $('rErr').hidden = true;
      meetAsk();
    }
    /* the whole name typed and nothing tapped: that company, when exactly one carries the name */
    function pickExact() {
      if (!$('rC') || $('rC').value !== '' || !$('rCq')) return;
      var want = $('rCq').value.trim().toLowerCase(), found = [];
      if (!want) return;
      B.companies.forEach(function (n, i) { if (n.trim().toLowerCase() === want && (!B.pickable || B.pickable(i))) found.push(i); });
      if (found.length === 1) pickChoose(found[0]);
    }
    function openMyRecord() {
      var k = myRec.kind, went = k === 'orientation' || k === 'workshop', recent = recentCompanies(), mates = [];
      /* a company that is switched off, or still waiting for the admin, takes no new entry */
      if (B.pickable) recent = recent.filter(function (i) { return B.pickable(i); });
      /* on the store: his own team first, then the sales agents of the other teams (a deal shared across teams shows to both managers) */
      var others = [];
      TEAM.forEach(function (p, i) { if (i !== ME && (B.mates === undefined || i < B.mates)) (B.own !== undefined && i >= B.own ? others : mates).push('<option value="' + i + '">' + esc(p.name) + '</option>'); });
      if (others.length) mates = ['<optgroup label="' + esc(t('Your team')) + '">' + mates.join('') + '</optgroup><optgroup label="' + esc(t('Other teams')) + '">' + others.join('') + '</optgroup>'];
      var company = companyField(myRec.company, recent);
      var date = '<label class="fld">' + t('Date') + '<input type="date" id="rD" min="' + iso(W12) + '" max="' + iso(0) + '" value="' + iso(0) + '"></label>';
      var mate = function (label) { return '<label class="fld">' + label + '<select id="rS"><option value="">' + t('No one') + '</option>' + mates.join('') + '</select></label>'; };
      var unit = '<label class="fld">' + t('Unit code') + '<input id="rU" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><p class="chk wait" id="rChk">' + t('Type the unit code to see the unit.') + '</p>';
      var price = function (label) { return '<label class="fld">' + label + '<input id="rV" type="text" inputmode="numeric" autocomplete="off"></label>'; };
      var body;
      if (went) body = company + '<div class="range">' + date + mate(t('Also went')) + '</div>';
      else if (k === 'meeting') body = company + meetProject() + '<div class="range">' + meetType() + date + '</div>' + whereField('rW2');
      else if (k === 'reservation') body = company + unit + meetBox() + '<div class="range">' + price(t('Reservation price, EGP')) + date + '</div>' + mate(t('Split the deal with'));
      else body = '<label class="fld">' + t('Which reservation was signed') + '<select id="rR">' + (A.open.length ? choose() : '') + A.open.map(function (e) { return '<option value="' + esc(e.id) + '">' + esc(e.u + ' · ' + book[e.c].name + ' · ' + fmt(e.d)) + '</option>'; }).join('') + '<option value="">' + t('A unit with no reservation recorded') + '</option></select></label>' +
        '<div class="form" id="rFree"' + (A.open.length ? ' hidden' : '') + '>' + company + unit + mate(t('Split the deal with')) + '</div>' + meetBox() + MM.contractPlan.field(undefined, '') + '<div class="range">' + price(t('Contract price, EGP')) + date + '</div>';
      showSheet('<div><h3>' + t('Record') + '</h3><p class="role">' + t('Entered under your name: {name}', { name: nm(WHO.name) }) + '</p></div><div class="form">' +
        '<div class="chips">' + ['orientation', 'workshop', 'meeting', 'reservation', 'contract'].map(function (x) { return '<button class="chip" type="button" data-k="' + x + '" aria-pressed="' + (k === x) + '">' + KIND[x] + '</button>'; }).join('') + '</div>' + body +
        '<p class="note bad" id="rErr" hidden></p><button class="btn" type="button" id="rSave">' + SAVE[k] + '</button></div>');
      if (k === 'contract') fromReservation(); else meetAsk();
    }
    function grouped(v) { return Math.round(v).toLocaleString('en-US'); }
    function fromReservation() {
      var rs = A.open.filter(function (e) { return e.id === $('rR').value; })[0], v = $('rV');
      $('rFree').hidden = !!rs || unpicked('rR');
      if (rs) { v.value = grouped(rs.v); v.dataset.auto = '1'; } else if (v.dataset.auto) v.value = '';
      planList();
      meetAsk();
    }
    /* ---- THE PAYMENT PLAN OF A CONTRACT (build 141; Muhanad, 2026-10-11) --------------------------------
       A contract kept the unit, the price and the names, and not how the customer is paying. Agreed with
       him on a mock the same day, his four answers: the plan must be picked before a contract is saved;
       an offer's plans stay in the list after the offer ends; a special deal ("Another plan") asks for
       its down payment and its years; a contract recorded before this stays as it is, with no plan, and
       the admin can add it. The list, its words and the reading of the two numbers are one piece of code
       for this form, the manager's and the admin's (MM.contractPlan, js/auth.js). The rule itself is the
       store's (mm_record: MM_NO_PLAN): this form only does not send what the store would refuse.
       The plans offered follow the UNIT: the reservation's, or the one whose code is typed. A plan that
       does not apply to that unit leaves the list, and leaves the choice if it was the one chosen. */
    function planProduct() {
      var rs = $('rR') && $('rR').value ? A.open.filter(function (e) { return e.id === $('rR').value; })[0] : null, u;
      if (rs) return rs.p;
      u = $('rU') ? B.unit($('rU').value.trim().toUpperCase()) : null;
      return u ? B.productOf(u) : undefined;
    }
    function planList() {
      var s = $('rPl'), was;
      if (!s) return;
      was = s.value;
      s.innerHTML = MM.contractPlan.options(planProduct(), was);
      if (s.value !== was) s.value = '';
      $('rPlO').hidden = s.value !== 'other';
    }
    /* the plan as the form holds it, onto the entry `r`; or the sentence that says what is missing */
    function planOnto(r) {
      var pl = MM.contractPlan.read($('rPl').value, r.p, $('rPd').value, $('rPy').value);
      if (pl.missing) return pl.missing === 'plan' ? t('Pick the payment plan the customer signed.') : t('Type the down payment, from 0 to 100, and the years, up to 30.');
      r.pl = pl.id; r.pd = pl.down; r.py = pl.years;
      return '';
    }
    function planRow(e) { return [t('Payment plan'), e.pl ? nm(MM.contractPlan.text(e.pl, e.pd, e.py)) : t('Not recorded')]; }
    function checkUnit() {
      var box = $('rChk'), code = $('rU').value.trim().toUpperCase(), u = B.unit(code), v = $('rV'), listed, free;
      planList();
      if (!code) { box.className = 'chk wait'; box.textContent = t('Type the unit code to see the unit.'); return; }
      if (!u) { box.className = 'chk bad'; box.textContent = t('No unit has this code. Check it and type it again.'); return; }
      listed = u.listPrice || u.finalPrice; free = B.available(code);
      box.className = 'chk' + (free ? '' : ' warn');
      box.textContent = [prod(B.productOf(u)), u.area ? t('{n} m²', { n: u.area }) : '', listed ? t('list price EGP {n}', { n: grouped(listed) }) : '', free ? '' : t('shown as not available today')].filter(Boolean).join(' · ');
      if (listed && (!v.value || v.dataset.auto)) { v.value = grouped(listed); v.dataset.auto = '1'; }
    }
    function saveMyRecord() {
      var k = myRec.kind, bad = function (msg) { var n = $('rErr'); n.textContent = msg; n.hidden = false; };
      var date = B.fromIso($('rD').value), rs = null, r, u, code, v, e, d, need;
      if (!date || recAgo($('rD').value) !== B.agoOf(date)) return bad(t('Choose a date in the last 12 weeks.'));
      d = B.agoOf(date);
      r = { k: k, m: ME, date: date };
      if (k === 'contract' && unpicked('rR')) return bad(t('Choose which reservation was signed.'));
      if (k === 'contract' && $('rR').value) {
        rs = A.open.filter(function (x) { return x.id === $('rR').value; })[0];
        if (!rs) return bad(t('That reservation is no longer open.'));
        /* the contract keeps the reservation's company, unit and names: a split deal stays split */
        r.c = rs.c; r.u = rs.u; r.p = rs.p; r.of = rs.id; r.m = rs.m; if (rs.m2 !== undefined) r.m2 = rs.m2;
      } else {
        pickExact(); if ($('rC').value === '') return bad(t('Choose the brokerage company.'));
        r.c = +$('rC').value;
      }
      if (k === 'meeting') { if (manyProjects()) { if (!$('rJ').value) return bad(t('Choose the project.')); r.pj = $('rJ').value; } if (unpicked('rP')) return bad(t('Choose the unit type.')); r.p = $('rP').value; }
      if (k === 'reservation' || (k === 'contract' && !rs)) {
        code = $('rU').value.trim().toUpperCase(); u = B.unit(code);
        if (!code) return bad(t('Enter the unit code.'));
        if (!u) return bad(t('No unit has this code. Check it and type it again.'));
        /* one unit, one open reservation, one contract: judged on the team's rows, his own or a colleague's */
        if (all.some(function (x) { return x.k === 'contract' && String(x.u).toUpperCase() === code; })) return bad(t('A contract is already recorded on {code}.', { code: code }));
        if (all.some(function (x) { return x.k === 'reservation' && !x.end && String(x.u).toUpperCase() === code; })) return bad(t('There is already an open reservation on {code}.', { code: code }));
        r.u = u.code; r.p = B.productOf(u);
      }
      if (k === 'reservation' || k === 'contract') {
        /* the price as typed, in pounds: digits only, in either script (js/inventory.js reads both) */
        v = MM.inventory.num($('rV').value);
        if (!(v > 0)) return bad(t('Enter the price in EGP.'));
        r.v = v;
      }
      /* build 141: no contract without the plan it was signed on */
      need = k === 'contract' ? planOnto(r) : ''; if (need) return bad(need);
      if (!rs && $('rS') && $('rS').value !== '') r.m2 = +$('rS').value;
      /* build 145: the meeting behind it, asked when none is recorded; a meeting says where it was */
      need = meetOnto(r); if (need) return bad(need);
      if (k === 'meeting') r.on = online('rW2');
      if ((k === 'orientation' || k === 'workshop') && events.some(function (x) { return x.k === k && x.c === r.c && x.d === d; }))
        return bad(k === 'orientation' ? t('You already recorded an orientation at {name} on {date}.', { name: B.companies[r.c], date: fmt(d) }) : t('You already recorded a workshop at {name} on {date}.', { name: B.companies[r.c], date: fmt(d) }));
      var saved = function (e) {
        if (!e) return bad(t('This could not be saved. Try again.'));
        myRec.company = -1;
        load(); refresh(); compute(); closeSheet(); draw(true);
        toast(t(sayDemo(B) ? 'Saved in this demo: {what}' : 'Saved: {what}', { what: KIND[e.k] + ' · ' + book[e.c].name }));
      };
      e = B.add(r);
      /* the store answers later, and may refuse (build 127): the button waits, and a refusal is said in words */
      if (e && typeof e.then === 'function') {
        var btn = $('rSave'); btn.disabled = true; btn.classList.add('busy');
        e.then(saved, function (err) { if ($('rSave')) { $('rSave').disabled = false; $('rSave').classList.remove('busy'); bad(refused(err, code || (rs && rs.u) || '', r.c, d)); } });
        return;
      }
      saved(e);
    }
    /* the store's refusal, in words. The codes are sql/02_functions.sql's. */
    function refused(err, code, c, d) {
      var m = String((err && err.message) || ''), k = MY ? myRec.kind : recKind;
      if (m === 'offline') return t('No connection. This was not saved. Try again when you are online.');
      if (m === 'MM_UNIT_RESERVED') return t('There is already an open reservation on {code}.', { code: code });
      if (m === 'MM_UNIT_CONTRACTED') return t('A contract is already recorded on {code}.', { code: code });
      if (m === 'MM_RESERVATION_NOT_OPEN') return t('That reservation is no longer open.');
      /* build 135, a manager's entry: the person he chose has left his team since the page was opened */
      if (m === 'MM_NOT_YOUR_TEAM' || m === 'MM_NO_SUCH_PERSON') return t('This sales agent is no longer in your team. Open the page again and choose another.');
      if (m === 'MM_VISIT_ALREADY_RECORDED' && !MY && B.companies[c] !== undefined) return twice(k, recFor, c, d);
      if (m === 'MM_VISIT_ALREADY_RECORDED' && B.companies[c] !== undefined) return k === 'workshop' ? t('You already recorded a workshop at {name} on {date}.', { name: B.companies[c], date: fmt(d) }) : t('You already recorded an orientation at {name} on {date}.', { name: B.companies[c], date: fmt(d) });
      if (m === 'MM_SALES_AGENT_ONLY') return t('An entry is always in a sales agent’s name. Choose the sales agent.');
      /* build 141: the store's own refusal of a contract with no plan, or with numbers that cannot be */
      if (m === 'MM_NO_PLAN') return t('Pick the payment plan the customer signed.');
      /* build 145: the meeting behind a reservation */
      if (m === 'MM_MEETING_ASKED') { meetAsk(); return t('Answer the question about the meeting first.'); }
      if (m === 'MM_BAD_MEETING') return t('The meeting must be on or before this date, and no more than 12 weeks before it.');
      if (m === 'MM_NO_NOTE') return t('Write a short note: “Other” needs one.');
      if (m === 'MM_BAD_PLAN') return t('Type the down payment, from 0 to 100, and the years, up to 30.');
      if (m === 'MM_BAD_DATE') return t('Choose a date in the last 12 weeks.');
      if (m === 'MM_NO_TEAM') return t('Your account is not in a team yet. Ask the admin to add you to one.');
      if (m === 'MM_NO_COMPANY') return t('This company is no longer on the list. Choose another.');
      /* build 149: a company the admin gave to other sales agents */
      if (m === 'MM_NOT_THEIR_COMPANY') return MY ? t('The admin gave this company to a colleague. Ask the admin to add you to it.') : t('The admin gave this company to other sales agents. Choose one of them, or ask the admin to add this one.');
      if (m === 'MM_TOO_LATE') return t('You can correct an entry on the day you made it. After that, your manager corrects it.');
      if (m === 'MM_NOT_SIGNED_IN') return t('You are signed out. Sign in again.');
      return t('This could not be saved. Try again.');
    }
    function profileMy() {
      var ini = WHO.name.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
      var fact = function (f) { return '<div><span>' + f[0] + '</span><b>' + f[1] + '</b></div>'; };
      return '<section class="card wide"><div class="me"><div class="av">' + esc(ini) + '</div><div><h1>' + esc(WHO.name) + '</h1><p>' + title(WHO.title) + (WHO.code ? ' · ' + nm(WHO.code) : '') + '</p></div></div></section>' +
        '<section class="card"><h2>' + t('Your account') + '</h2><div class="facts">' +
          [[t('Developer'), 'Eliwah Group'], [t('Projects'), ((window.ELI_CONFIG && ELI_CONFIG.projects) || []).filter(function (p) { return !p.soon; }).map(function (p) { return p.name; }).join(', ')], MGR ? [t('Reports to'), nm(MGR.name) + (AR ? '، ' : ', ') + title(MGR.title)] : null, [t('What you see'), t('Your own activity only')], [t('What your manager sees'), t('Everything you record here')]].filter(Boolean).map(fact).join('') + '</div></section>' +
        '<section class="card"><h2>' + t('What the words mean') + '</h2><dl class="defs">' +
          [['ink', t('Special request'), t('An offer a company asked you for. It is counted when you send the offer: there is nothing to type. A broadcast is an offer sent to no one in particular.')],
            ['ink', t('Orientation'), t('A visit to a brokerage company to present the project. It led to a request when the company asked within 7 business days.')],
            ['ink', t('Workshop'), t('A working session at a company that asks a lot and has brought no meeting. It led to a meeting when one followed within 14 business days.')],
            ['active', STATE.active, t('Asked you for an offer in the last two weeks.')], ['quiet', STATE.quiet, t('Was asking you, then nothing for two weeks.')], ['inactive', STATE.inactive, t('No request to you for a month.')],
            ['ink', t('Effective'), t('Brought at least one meeting in the dates shown.')]].map(function (d) { return '<div><i class="s-' + d[0] + '"></i><dt>' + d[1] + '</dt><dd>' + d[2] + '</dd></div>'; }).join('') + '</dl></section>' +
        '<section class="card"><h2>' + t('Settings') + '</h2><div class="facts"><div><span>' + t('Language') + '</span><b><span class="chips"><button class="chip" type="button" data-lang="en" lang="en" aria-pressed="' + !AR + '">English</button><button class="chip" type="button" data-lang="ar" lang="ar" aria-pressed="' + AR + '">العربية</button></span></b></div>' + fact([t('Opens on'), t('Last 30 days')]) + '</div>' +
          (B.recorded() ? '<button class="btn ghost" type="button" id="wipe">' + t(sayDemo(B) ? 'Clear what was recorded in this demo' : 'Clear what I recorded on this phone') + '</button>' : '') +
          (B.demo ? '' : '<a class="btn ghost" href="login.html?change=1&next=' + (MY ? 'my.html' : 'manager.html') + '">' + t('Change password') + '</a>') +
          '<button class="btn ghost" type="button" id="out">' + t('Sign out') + '</button></section>' +
        '<p class="note center">' + t(sayDemo(B) ? 'Eliwah Group · My activity · demo figures' : 'Eliwah Group · My activity') + '</p>';
    }

    /* ==== BUILD 186: the new My activity (designed as try-out 186 with Muhanad, 2026-11-19) ==================================
       Order: sales, the special-requests curve, active companies (the four groups open their lists,
       the gone-quiet names on the page), today's broadcasts as a ring, request to contract, what I entered.
       Every figure is the page's own (A.tot, A.prev, count4, book, events); nothing is typed in. */
    /* ALL TIME: from the first entry (Round 1: the older ones are read when it is chosen; the demo book has 12 weeks). */
    (function () { var o = Math.max(1, B.first || 0); events.forEach(function (e) { if (e.d > o) o = e.d; }); if (!ADM) PERIODS.splice(PERIODS.length - 1, 0, ['ever', t('All time'), o, 0]); })();
    var SEG186 = [['today', t('Today')], ['week', t('Week')], ['month', t('30 days')], ['ever', t('All time')]], seg186Last = -1;
    function head186() {
      var h = head(t('My activity')), inSeg = SEG186.some(function (s) { return s[0] === period.key; });
      /* round 10, from his reference video: the orange "chosen" pill SLIDES from the last choice to the new one */
      var at186 = SEG186.map(function (s) { return s[0]; }).indexOf(period.key), from186 = seg186Last < 0 ? at186 : seg186Last;
      var pill = at186 < 0 ? '' : '<i class="pill186" aria-hidden="true" style="--a:' + from186 + ';--b:' + at186 + '"></i>';
      if (at186 >= 0) seg186Last = at186;
      var seg = '<div class="segrow186"><div class="seg186" role="group" aria-label="' + esc(t('Dates')) + '">' + pill + SEG186.map(function (s) {
        return '<button type="button" data-r="' + s[0] + '" aria-pressed="' + (period.key === s[0]) + '">' + s[1] + '</button>';
      }).join('') + '</div><button type="button" class="dates186" aria-pressed="' + !inSeg + '" aria-label="' + esc(t('Choose dates')) + '">' + svg('cal') + '</button></div>';
      var at = h.indexOf('<div class="menu"'); if (at < 0) at = h.indexOf('<p class="showing"'); if (at < 0) at = h.length;
      var seen = false; try { seen = !!localStorage.getItem('tour186-seen'); } catch (e) { /* not remembered */ }
      h = h.replace('</h1>', '</h1><button class="tour186' + (seen ? '' : ' fresh') + '" type="button" aria-label="' + esc(t('How this page works')) + '">?</button>');
      at = h.indexOf('<div class="menu"'); if (at < 0) at = h.indexOf('<p class="showing"'); if (at < 0) at = h.length;
      return h.slice(0, at) + seg + h.slice(at);
    }
    function base186() { return A.prevBase === 'lastweek' ? t('last week by this day') : t('the time before'); }
    function card186Sales() {
      /* build 191 (Muhanad, 2026-11-20: "all the dashboard to be interactive with the dates selected", the
         sales view): the reserved figure is the reservations MADE IN THESE DATES that are still not signed.
         Until 190 it was every reservation open today, whatever dates were chosen. */
      var openIn = A.open.filter(function (e) { return e.d <= period.from && e.d >= period.to; });
      var n = A.tot, held = openIn.reduce(function (a, e) { return a + (e.m2 !== undefined ? e.v / 2 : e.v); }, 0);
      var fig = '<span data-n="' + mil(n.value) + '" data-dec="1">' + mil(n.value) + '</span>', delta = '';
      if (A.prev) {
        var d = n.value - A.prev.value;
        delta = d === 0 ? '<p class="delta186 same">' + t('The same as {b}', { b: base186() }) + '</p>'
          : '<p class="delta186 ' + (d > 0 ? 'up' : 'down') + '"><i>' + (d > 0 ? '↑' : '↓') + '</i>' + money(Math.abs(d)) + ' ' + (d > 0 ? t('more than') : t('less than')) + ' ' + base186() + '</p>';
      }
      return '<section class="card hero186"><h2>' + t('My sales') + '</h2>' +
        '<div class="sales"><b>' + (AR ? fig + ' <small>' + t('million EGP') + '</small>' : '<small>EGP</small>' + fig + 'M') + '</b></div>' + delta +
        '<p class="sub186">' + (n.contract ? t('{x} signed', { x: '<b>' + count(n.contract, 'contract') + '</b>' }) : t('No contract signed in these dates')) +   /* build 192: one sentence, so the Arabic reads اتمضى عقد واحد / اتمضى 3 عقود */
        (openIn.length ? ' · <b>' + money(held) + '</b> ' + t('reserved, not signed yet') : '') + '</p></section>';
    }
    function smooth186(pts) {
      if (pts.length < 2) return '';
      var p = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1), i;
      for (i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        p += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ', ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ', ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
      }
      return p;
    }
    function card186Curve() {
      var n = A.tot, len = period.from - period.to + 1, shift = A.prevBase === 'lastweek' ? 7 : len;
      var top = '<section class="card curve186"><h2>' + t('Special requests') + ' <em>' + (A.prev ? vs(n.special, A.prev.special, A.prevBase) : '') + '</em></h2>' +
        '<button class="big186" type="button" data-s="offers"><b data-n="' + n.special + '">' + n.special + '</b><span>' + t('to {x}', { x: count(asked186(period.from, period.to), 'company') }) + '</span></button>';
      /* build 191 (Muhanad, 2026-11-20): "to companies, one by one" said nothing; now: to how many DIFFERENT
         companies. The same count, by the same rule, as the big number on Active companies. */
      if (len < 2) return top + '</section>';
      var by = {}, cur = [], was = [], run = 0, run2 = 0, i;
      events.forEach(function (e) { if (e.k === 'offer' && e.c !== null) by[e.d] = (by[e.d] || 0) + 1; });
      for (i = period.from; i >= period.to; i--) { run += by[i] || 0; cur.push(run); run2 += by[i + shift] || 0; was.push(run2); }
      var W = 358, H = 84, max = Math.max(run, A.prev ? run2 : 0, 1), N = cur.length;
      var pt = function (v, j) { return [N === 1 ? W : j / (N - 1) * W, H - 3 - v / max * (H - 10)]; };
      var line = smooth186(cur.map(pt)), old = A.prev ? smooth186(was.map(pt)) : '', end = pt(run, N - 1);
      var mid = Math.round((period.from + period.to) / 2);
      /* each day's own requests as a faint bar at the foot: the rhythm (which days went quiet) */
      var daily = [], dmax = 1; for (i = period.from; i >= period.to; i--) { daily.push(by[i] || 0); dmax = Math.max(dmax, by[i] || 0); }
      var bw = Math.max(1, W / N * .55), bars = daily.map(function (v, j) { if (!v) return ''; var h = v / dmax * 26, x = (N === 1 ? W : j / (N - 1) * W) - bw / 2; return '<rect x="' + x.toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1" fill="rgba(255,236,214,.13)"/>'; }).join('');
      C186 = { from: period.from, cur: cur, was: A.prev ? was : null, daily: daily, N: N, W: W, H: H, max: max, base: A.prevBase === 'lastweek' ? t('last week') : t('the time before') };
      return top + '<div class="chart186" aria-label="' + esc(t('Drag across the graph to read each day')) + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs><linearGradient id="g186" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#A8D957" stop-opacity=".34"/><stop offset="1" stop-color="#A8D957" stop-opacity="0"/></linearGradient></defs>' +
        bars + '<path d="' + line + ' L' + W + ' ' + H + ' L0 ' + H + ' Z" fill="url(#g186)"/>' +
        (old ? '<path d="' + old + '" fill="none" stroke="rgba(255,236,214,.38)" stroke-width="1.5" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>' : '') +
        '<path d="' + line + '" fill="none" stroke="#A8D957" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>' +
        '<i class="end186" style="left:calc(' + (end[0] / W * 100).toFixed(2) + '% - 5px);top:' + (end[1] - 5).toFixed(1) + 'px"></i>' +
        '<i class="line186" hidden></i><i class="dot186" hidden></i><i class="ghost186" hidden></i></div>' +
        '<div class="tip186" hidden></div>' +
        '<div class="axis186"><span>' + fmt(period.from) + '</span><span>' + fmt(mid) + '</span><span>' + fmt(period.to) + '</span></div>' +
        '<div class="key186"><span>' + t('These dates') + '</span>' + (old ? '<span class="was">' + (A.prevBase === 'lastweek' ? t('Last week') : t('The time before')) + '</span>' : '') + '<span class="bar">' + t('Each day') + '</span></div>' +
        '<p class="hint186">' + t('Drag across the graph to read any day.') + '</p></section>';
    }
    /* THE GRAPH ANSWERS WHEN TOUCHED (Muhanad, 2026-11-19: "the graph is not interactive ... how it could benefit
       the sales"). A finger on the graph reads one day: that day's requests, the total so far, and where he stood
       at the same point the time before (ahead or behind: his pace). "Open this day" turns the whole page to it. */
    var C186 = null, pick186 = null;
    function scrub186(chart, clientX) {
      var C = C186; if (!C) return;
      var r = chart.getBoundingClientRect(), k = Math.max(0, Math.min(1, (clientX - r.left) / r.width)), j = Math.round(k * (C.N - 1));
      var x = C.N === 1 ? r.width : j / (C.N - 1) * r.width, yOf = function (v) { return (C.H - 3 - v / C.max * (C.H - 10)) / C.H * r.height; };
      var d = C.from - j, now = C.cur[j], was = C.was ? C.was[j] : null, gap = was === null ? null : now - was;
      pick186 = d;
      var q = function (s) { return chart.querySelector(s); }, tip = chart.parentNode.querySelector('.tip186');
      q('.line186').hidden = false; q('.line186').style.left = x + 'px';
      q('.dot186').hidden = false; q('.dot186').style.cssText = 'left:' + (x - 6) + 'px;top:' + (yOf(now) - 6) + 'px';
      if (was !== null) { q('.ghost186').hidden = false; q('.ghost186').style.cssText = 'left:' + (x - 4) + 'px;top:' + (yOf(was) - 4) + 'px'; }
      tip.hidden = false;
      tip.innerHTML = '<b>' + B.dateOf(d).toLocaleDateString(AR ? 'ar-EG' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + '</b>' +
        '<span>' + t('{n} that day', { n: C.daily[j] }) + ' · ' + t('{n} so far', { n: now }) + '</span>' +
        (gap === null ? '' : '<span class="' + (gap > 0 ? 'up' : gap < 0 ? 'down' : '') + '">' + (gap > 0 ? t('{n} ahead of {b}', { n: gap, b: C.base }) : gap < 0 ? t('{n} behind {b}', { n: -gap, b: C.base }) : t('level with {b}', { b: C.base })) + '</span>') +
        '<button type="button" class="day186">' + t('Open this day') + '</button>';   /* build 192: the arrow is drawn by css/manager.css, pointing the way the page reads */
      var tw = tip.offsetWidth, cw = chart.parentNode.clientWidth, left = Math.max(0, Math.min(cw - tw, x + chart.offsetLeft - tw / 2));
      tip.style.left = left + 'px'; tip.style.top = Math.max(0, chart.offsetTop - tip.offsetHeight - 8) + 'px';
    }
    function unscrub186() {
      [].forEach.call(document.querySelectorAll('.line186, .dot186, .ghost186, .tip186'), function (el) { el.hidden = true; });
    }
    (function () {
      var on = null;
      document.addEventListener('pointerdown', function (e) {
        var ch = e.target.closest && e.target.closest('.chart186');
        if (ch) { on = ch; scrub186(ch, e.clientX); return; }
        if (e.target.closest && e.target.closest('.day186')) return;
        if (!e.target.closest || !e.target.closest('.tip186')) unscrub186();
      });
      document.addEventListener('pointermove', function (e) { if (on) scrub186(on, e.clientX); else if (e.pointerType === 'mouse') { var ch = e.target.closest && e.target.closest('.chart186'); if (ch) scrub186(ch, e.clientX); } });
      document.addEventListener('pointerup', function () { on = null; });
      document.addEventListener('pointercancel', function () { on = null; });
      document.addEventListener('click', function (e) {
        if (!e.target.closest || !e.target.closest('.day186') || pick186 === null) return;
        openDay186(pick186);
      });
    })();

    /* THE DAY WINDOW (Muhanad, 2026-11-19: "when the user click open this day open a glassy window and blur the
       background"). A floating glass window over the blurred page: that day's figures, the companies that asked
       (each opens its history), and what he entered. The page underneath stays where it was. */
    function openDay186(d) {
      var C = C186, j = C ? C.from - d : -1;
      var asked = {}, nb = 0, sold = 0, nc = 0;
      events.forEach(function (e) {
        if (e.d !== d) return;
        if (e.k === 'offer' && e.c !== null) asked[e.c] = (asked[e.c] || 0) + 1;
        else if (e.k === 'offer') nb++;
        else if (e.k === 'contract') { nc++; sold += e.m2 !== undefined ? e.v / 2 : e.v; }
      });
      var cos = Object.keys(asked).map(function (c) { return { c: book[c], n: asked[c] }; }).filter(function (x) { return x.c; }).sort(function (a, b) { return b.n - a.n || a.c.name.localeCompare(b.c.name); });
      var nreq = cos.reduce(function (a, x) { return a + x.n; }, 0);
      var ent = events.filter(function (e) { return e.d === d && e.k !== 'offer' && e.k !== 'cancel'; });
      var pace = '';
      if (C && j >= 0 && j < C.N) { var now = C.cur[j], was = C.was ? C.was[j] : null, gap = was === null ? null : now - was;
        pace = '<p class="pace186">' + t('{n} so far in these dates', { n: now }) + (gap === null ? '' : ' · <b class="' + (gap > 0 ? 'up' : gap < 0 ? 'down' : '') + '">' + (gap > 0 ? t('{n} ahead of {b}', { n: gap, b: C.base }) : gap < 0 ? t('{n} behind {b}', { n: -gap, b: C.base }) : t('level with {b}', { b: C.base })) + '</b>') + '</p>'; }
      var date = B.dateOf(d).toLocaleDateString(AR ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      var html = '<div class="win186" role="dialog" aria-modal="true" aria-label="' + esc(date) + '"><button class="x186" type="button" aria-label="' + esc(t('Close')) + '">✕</button>' +
        '<p class="eyebrow">' + t('One day') + '</p><h3>' + date + '</h3>' + pace +
        '<div class="kv186"><div><b>' + nreq + '</b><span>' + t('Special requests') + '</span></div><div><b>' + cos.length + '</b><span>' + t('Companies asked') + '</span></div><div><b>' + nb + '</b><span>' + t('Broadcasts') + '</span></div>' +
        (nc ? '<div><b>' + money(sold) + '</b><span>' + t('Sold') + '</span></div>' : '') + '</div>' +
        (cos.length ? '<p class="sec186">' + t('Who asked') + '</p><div class="rows">' + cos.map(function (x) {
          return '<button class="row" type="button" data-c="' + x.c.id + '"><span class="nm">' + esc(x.c.name) + '</span><span class="val">' + x.n + '</span><span class="sub">' + pill(x.c.state) + '</span></button>'; }).join('') + '</div>'
          : '<p class="note">' + t('No special request that day.') + '</p>') +
        (ent.length ? '<p class="sec186">' + t('What you entered') + '</p><div class="rows">' + ent.map(entryRow).join('') + '</div>' : '') + '</div>';
      var o = document.getElementById('day186'); if (!o) { o = document.createElement('div'); o.id = 'day186'; document.body.appendChild(o); }
      o.innerHTML = html; o.scrollTop = 0; document.documentElement.classList.add('is-locked');
      requestAnimationFrame(function () { o.classList.add('on'); });
      unscrub186();
    }
    function closeDay186() { var o = document.getElementById('day186'); if (!o || !o.classList.contains('on')) return; o.classList.remove('on'); document.documentElement.classList.remove('is-locked'); }
    document.addEventListener('click', function (e) {
      var o = document.getElementById('day186'); if (!o || !o.classList.contains('on')) return;
      if (e.target.closest('.x186') || e.target === o) { closeDay186(); return; }
      if (e.target.closest('[data-c], [data-e]')) closeDay186();
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDay186(); });
    var COL186 = { active: '#2FBF8F', quiet: '#F2C037', inactive: '#7C8794', never: 'rgba(255,236,214,.16)' };
    /* THE COMPANIES FOLLOW THE DATES (Muhanad, 2026-11-19: "is interactive with the selected data or not? ...
       this is important"). The big number: the companies that asked her for an offer in the dates, of all the
       companies she serves, against the same window before. The four groups: how the companies stood on the
       LAST day of the dates (stateAt), which is today for every choice but a custom range in the past. */
    function asked186(from, to) { var s = {}; events.forEach(function (e) { if (e.k === 'offer' && e.c !== null && e.d <= from && e.d >= to) s[e.c] = 1; }); return Object.keys(s).length; }
    function groups186() {
      /* build 191 (Muhanad, 2026-11-20: "all the dashboard to be interactive with the dates selected"; the
         sales view only, the manager's groups keep their fixed rules). Until 190 the four groups were the
         fixed 14 / 28-day states, so "Active companies 7" sat above "Active 0". Now, for the chosen dates:
           active   = asked you in these dates (always the big number above it)
           quiet    = asked you in the days just before them (as many days, at least 14), not in them
           inactive = asked you before that, nothing since
           never    = no request to you up to the last day of the dates
         Requests after the last day are not looked at: the groups read as they stood then. */
      var back = BACK186(), g = { active: [], quiet: [], inactive: [], never: [] };
      book.forEach(function (c) {
        var inD = 0, before = 0, older = 0;
        c.asked.forEach(function (d) { if (d < period.to) return; if (d <= period.from) inD++; else if (d <= period.from + back) before++; else older++; });
        if (c.bf !== null) older++;   /* Round 1: it asked before the entries on this page */
        c.n186 = inD;
        g[inD ? 'active' : before ? 'quiet' : older ? 'inactive' : 'never'].push(c);
      });
      g.active.sort(function (a, b) { return b.n186 - a.n186 || b.total - a.total || a.name.localeCompare(b.name); });
      ['quiet', 'inactive', 'never'].forEach(function (k) { g[k].sort(function (a, b) { return b.total - a.total || a.name.localeCompare(b.name); }); });
      return g;
    }
    function BACK186() { return Math.max(period.from - period.to + 1, 14); }
    function rule186(key) {
      return key === 'active' ? t('Asked you for an offer in these dates.')
        : key === 'quiet' ? t('Asked you in the {n} days before these dates, not in them.', { n: BACK186() })
        : key === 'inactive' ? t('Asked you before that, nothing since.') : t('Has not asked you for an offer yet.');
    }
    function openGroup186(key) {
      var list = groups186()[key];
      showSheet('<div><h3>' + STATE[key] + '</h3><p class="role">' + count(list.length, 'company') + ' · ' + rangeText() + '</p><p class="note">' + rule186(key) + '</p></div><div class="rows">' + list.map(function (c, i) {
        return '<button class="row rk" type="button" data-c="' + c.id + '"><span class="no">' + (i + 1) + '</span><span class="nm">' + esc(c.name) + '</span><span class="val">' + (key === 'active' ? c.n186 : c.total) + '</span><span class="sub">' + pill(key) + '</span></button>';
      }).join('') + '</div>');
    }
    MM.openGroup186 = openGroup186;
    /* the guided tour (js/tour186.js) moves the finger across the graph itself, to show what a touch does */
    MM.scrub186 = scrub186; MM.unscrub186 = unscrub186;
    function card186Reach() {
      var tot = book.length, len = period.from - period.to + 1, shift = A.prevBase === 'lastweek' ? 7 : len, keys = ['active', 'quiet', 'inactive', 'never'];
      var n = asked186(period.from, period.to), pct = tot ? Math.round(n / tot * 100) : 0, g = groups186(), cmp = '';
      if (A.prev) { var was = asked186(period.from + shift, period.to + shift), d = n - was; cmp = d === 0 ? t('the same as {b}', { b: base186() }) : (d > 0 ? t('{n} more than', { n: d }) : t('{n} fewer than', { n: -d })) + ' ' + base186(); }
      var quiet = g.quiet;   /* build 191: for every choice of dates, not only dates that end today */
      var when = period.from === period.to ? (period.to === 0 ? t('today') : t('on {date}', { date: fmt(period.to) })) : t('in these dates');
      return '<section class="card reach186"><h2>' + t('Active companies') + ' <em>' + periodName() + '</em></h2>' +
        '<div class="big186 still"><b data-n="' + n + '">' + n + '</b><span>' + t('of {n}', { n: tot }) + '</span><i class="pct186">' + pct + '%</i></div>' +
        '<p class="sub186">' + t('asked you for an offer {when}', { when: when }) + (cmp ? ' · <b>' + cmp + '</b>' : '') + '</p>' +
        '<p class="grp186">' + t('Your {n} companies in these dates', { n: tot }) + '</p>' +
        '<div class="stack186" aria-hidden="true">' + keys.map(function (k) { return g[k].length ? '<i style="flex:' + g[k].length + ';background:' + COL186[k] + '"></i>' : ''; }).join('') + '</div>' +
        '<div class="states186">' + keys.map(function (k) { return '<button type="button" class="st186" data-g186="' + k + '"><i style="background:' + COL186[k] + '"></i><span>' + STATE[k] + '</span><b>' + g[k].length + '</b></button>'; }).join('') + '</div>' +
        (quiet.length ? '<p class="call186">' + t('Gone quiet: worth a call today') + '</p><div class="rows">' + quiet.slice(0, 3).map(function (c) {
          return '<button class="row q186" type="button" data-c="' + c.id + '"><span class="nm">' + esc(c.name) + '</span><span class="val">' + c.total + '</span><span class="sub">' + ago(c) + '</span></button>';
        }).join('') + '</div>' + (quiet.length > 3 ? '<button class="go" type="button" data-g186="quiet"><span>' + t('See all gone quiet') + '</span><b>' + quiet.length + '</b></button>' : '') : '') + '</section>';
    }
    function card186Ring() {
      var goal = Number(((typeof CONFIG !== 'undefined' && CONFIG.salesDay) || {}).broadcasts) || 0;
      if (!MY || !goal) return '';
      /* build 191 (Muhanad, 2026-11-20): the ring follows the dates. The target is the daily number times
         every day in the dates, Fridays and Saturdays included (his word: "it count friday and satarday"). */
      var days = period.from - period.to + 1, target = goal * days, isToday = period.from === 0 && period.to === 0;
      var done = events.filter(function (e) { return e.k === 'offer' && e.c === null && e.d <= period.from && e.d >= period.to && e.m === ME; }).length, C = 2 * Math.PI * 31, k = Math.min(1, done / target);
      var tip = t('The daily target is at least {b} offers sent as a general broadcast to your broker groups. An offer sent again to more chats still counts as one.', { b: goal });
      var label = done + '/' + target, fs = label.length <= 5 ? 18 : label.length <= 7 ? 14 : 12;
      var title = isToday ? t('Today’s broadcasts') : days === 1 ? t('Broadcasts on {date}', { date: fmt(period.to) }) : t('Broadcasts in these dates');
      var line = isToday ? (done >= goal ? t('Done for today: {x}.', { x: count(done, 'broadcast') }) : t('Send {b} offers to your broker groups today.', { b: goal }))
        : done >= target ? t('Target reached: {x}.', { x: count(done, 'broadcast') })
        : t('Target: {g} a day, every day: {b} for these dates.', { g: goal, b: target });
      return '<section class="card ring186"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="31" fill="none" stroke="rgba(168,217,87,.18)" stroke-width="10"/>' +
        '<circle cx="38" cy="38" r="31" fill="none" stroke="#A8D957" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + Math.max(0.1, k * C).toFixed(1) + ' 400" transform="rotate(-90 38 38)"/>' +
        '<text x="38" y="' + (38 + fs * .34).toFixed(1) + '" text-anchor="middle" fill="#fff" font-size="' + fs + '" font-weight="800">' + label + '</text></svg>' +
        '<div><h3>' + title + '</h3><p>' + line + '</p>' +
        '<button class="why" type="button" aria-expanded="false">' + t('How it counts') + '</button><span class="why-tip" role="note">' + esc(tip) + '</span></div></section>';
    }
    function card186Path() {
      var n = A.tot, eff = companyMatches('effective').length;
      var bare = A.list.filter(function (e) { return e.k === 'reservation' && e.nm; }).length;
      var rows = [
        ['offers', t('Special requests'), n.special, '#fff', ''],
        ['meeting', t('Meetings'), n.meeting, '#8C97A4', n.meeting ? t('1 for every {n} requests', { n: Math.max(1, Math.round(n.special / n.meeting)) }) : ''],
        ['reservation', t('Reservations'), n.reservation, '#F2C037', [bare ? t('{n} without a meeting', { n: bare }) : '', n.cancel ? t('{n} cancelled in these dates', { n: n.cancel }) : ''].filter(Boolean).join(' · ')],
        ['contract', t('Contracts'), n.contract, '#2FBF8F', n.value ? t('{v} total sales', { v: money(n.value) }) : '']];
      return '<section class="card path186"><h2>' + t('From request to contract') + '</h2><div class="steps186">' + rows.map(function (r) {
          return '<button type="button" class="step186" data-s="' + r[0] + '"><i style="background:' + r[3] + '"></i><span class="nm">' + r[1] + (r[4] ? '<small>' + r[4] + '</small>' : '') + '</span><b>' + r[2] + '</b></button>';
        }).join('') + '</div>' +
        '<div class="two186"><button type="button" class="mini186" data-s="orientation"><b>' + n.orientation + '</b><span>' + t('Orientations') + '</span>' + (n.orientation ? '<small>' + t('{n} led to a request', { n: A.led.orientation }) + '</small>' : '') + '</button>' +
        '<button type="button" class="mini186" data-s="workshop"><b>' + n.workshop + '</b><span>' + t('Workshops') + '</span>' + (n.workshop ? '<small>' + t('{n} led to a meeting', { n: A.led.workshop }) + '</small>' : '') + '</button></div>' +
        '<button class="go" type="button" data-go="effective"><span>' + t('Effective companies') + '<small>' + t('brought a meeting') + '</small></span><b>' + eff + '</b></button>' +
        '<button class="go" type="button" data-go="added"><span>' + t('Companies you added') + '<small>' + t('sent to the admin from an offer') + '</small></span><b>' + A.added.length + '</b></button></section>';
    }
    function my186() { return head186() + card186Sales() + card186Curve() + card186Reach() + card186Ring() + fmWants() + card186Path() + cardDirect() + cardEntered(); }

    /* ---- THE FIRST MONTH (Muhanad, 24 Dec 2026, on the picture he was shown: "yes build the first month start page in both
       apps"). A team that has just started has no time before to compare with. For its first thirty days (CONFIG.firstMonth) its
       Home for today answers four things instead: who sent today, by name, those who need the manager first; which companies
       nobody has contacted; which offers still wait for an answer. Any other dates chosen open the usual Home, and after the
       thirty days it is back by itself. Those above the managers see their teams first, then one of them.
         started      a sales agent has sent an offer himself. One his manager sent for him is not his sending.
         contacted    an offer sent to the company by name, a visit or a meeting. Never a broadcast.
         no result    a special request from the third day on, with no meeting, reservation or contract of its sales agent with
                      that company since, and no answer. "Still talking" asks again after seven days. */
    var ASK_FROM = 3, ASK_AGAIN = 7, CAME = { talking: t('Still talking'), nothing: t('Nothing came of it') };
    var fmL = { who: 'all', q: '' }, fmFrom = null, fmRest = [];
    function fmRows() {
      var ok = function (e) { return !e.wait && !e.ho && e.m >= 0 && e.m < OWN; };
      return events.filter(function (e) { return e.k === 'offer' && ok(e); }).concat((B.directs || []).filter(ok));
    }
    function firstMonth() {
      var F = typeof CONFIG !== 'undefined' ? CONFIG.firstMonth : null, first, live, age, i;
      if (!F || MY || ADM || !B.live || !OWN || B.leads === 0) return null;
      first = fmRows().reduce(function (m, e) { return Math.max(m, e.d); }, -1);
      for (i = 0; i < OWN; i++) if (B.early(i)) first = Math.max(first, B.first || 0);
      if (first < 0) return { first: null, day: 0, of: F.days };
      live = B.fromIso(F.live); age = live ? Math.min(first, Math.max(0, B.agoOf(live))) : first;
      return age < F.days ? { first: first, day: age + 1, of: F.days } : null;
    }
    function startOn() { return !MY && !ADM && period.from === 0 && period.to === 0 && period.key !== 'week' && !!firstMonth(); }
    /* each sales agent today, those who need the manager first */
    function fmPeople() {
      var by = {};
      fmRows().forEach(function (e) { (by[e.m] || (by[e.m] = [])).push(e); });
      return TEAM.slice(0, OWN).map(function (p, i) {
        var l = by[i] || [], now = l.filter(function (e) { return e.d === 0; }), n = function (ok) { return now.filter(ok).length; };
        var o = { id: i, name: p.name, team: B.teamOf(i), got: now.length > 0, b: n(function (e) { return kindOf(e) === 'broadcast'; }), r: n(function (e) { return kindOf(e) === 'special'; }), c: n(function (e) { return e.k === 'direct'; }),
          last: l.reduce(function (m, e) { return m === null ? e.d : Math.min(m, e.d); }, null), begun: l.length > 0 || B.early(i), opened: B.hasOpened(i) };
        o.rank = o.got ? 3 : o.begun ? 2 : o.opened === false ? 0 : 1;
        return o;
      }).sort(function (a, b) { return a.rank - b.rank || (a.rank === 2 ? (b.last === null ? 1e6 : b.last) - (a.last === null ? 1e6 : a.last) : a.b - b.b || a.r - b.r) || a.name.localeCompare(b.name); });
    }
    function fmCount(P) { return { got: P.filter(function (p) { return p.got; }).length, wait: P.filter(function (p) { return !p.got && p.begun; }).length, off: P.filter(function (p) { return !p.got && !p.begun; }).length }; }
    function fmTop(P, M) {
      var n = fmCount(P), N = P.length, days = '', last, d, who, list = [];
      var segs = [{ k: 'got', n: n.got, label: t('Sent today') }, { k: 'wait', n: n.wait, label: t('Nothing yet today') }, { k: 'off', n: n.off, label: t('Not started') }];
      if (M.first) {
        last = Math.min(M.first, 29); who = {};
        fmRows().forEach(function (e) { if (e.d <= last) (who[e.d] || (who[e.d] = {}))[e.m] = 1; });
        for (d = last; d >= 0; d--) list.push(Object.keys(who[d] || {}).length);
        days = '<div class="fm-days"><p><span>' + t('Sales agents who sent, day by day') + '</span><span>' + t('Yesterday') + ' <b>' + list[list.length - 2] + '</b></span></p><div class="fm-bars" aria-hidden="true">' +
          list.map(function (x, i) { return '<i' + (i === list.length - 1 ? ' class="now"' : '') + ' style="height:' + (x / N * 100).toFixed(0) + '%"></i>'; }).join('') + '</div><p class="ax"><span>' + fmt(last) + '</span><span>' + t('Today') + '</span></p></div>';
      }
      return '<section class="card fm-top"><h2>' + (B.monthTeams ? t('Sales agents') : t('Your team')) + ' <em>' + t('Today') + ' · ' + count(N, 'salesperson') + '</em></h2>' + gauge(segs, n.got, t('of {n} sent today', { n: N })) + days + '</section>';
    }
    function fmDots(n, on) { var s = '', i; for (i = 0; i < n; i++) s += '<i' + (i < on ? ' class="on"' : '') + '></i>'; return '<span class="dots" aria-hidden="true">' + s + '</span>'; }
    function fmGoal() { var g = Number(((typeof CONFIG !== 'undefined' && CONFIG.salesDay) || {}).broadcasts) || 0; return g > 0 && g <= 6 ? g : 0; }
    function fmAgent(p) {
      var goal = fmGoal(), sub = p.rank === 0 ? t('Has not opened the app') : p.rank === 1 ? (p.opened ? t('Opened the app, no offer yet') : t('No offers yet'))
        : p.rank === 2 ? (p.last === null ? t('No offer in the last 12 weeks') : p.last === 1 ? t('Last offer yesterday') : t('Last offer {date}', { date: fmt(p.last) }))
        : [p.r || !p.c ? (p.r ? count(p.r, 'special') : t('No special request today')) : '', p.c ? count(p.c, 'client') : ''].filter(Boolean).join(' · ');
      return '<button class="row fm-r" type="button" data-m="' + p.id + '"><span class="nm">' + nm(p.name) + '</span><span class="sub' + (p.rank < 3 ? ' hot' + (p.rank === 2 ? ' q' : '') : '') + '">' + sub + '</span>' +
        (p.begun ? '<span class="r">' + (goal ? fmDots(goal, p.b) : '') + '<b' + (p.b ? '' : ' class="z"') + ' aria-label="' + esc(count(p.b, 'broadcast')) + '">' + p.b + '</b></span>' : '') + '</button>';
    }
    function fmAgents(P) {
      var goal = fmGoal(), tip = t('The daily target is at least {b} offers sent as a general broadcast to your broker groups. An offer sent again to more chats still counts as one.', { b: goal });
      return '<section class="card duty-card"><h2>' + t('Who sent today') + (goal ? ' <em><button class="why" type="button" aria-expanded="false">' + t('{x} each', { x: count(goal, 'broadcast') }) + '</button><span class="why-tip" role="note">' + esc(tip) + '</span></em>' : '') + '</h2>' +
        '<div class="rows' + (P.length > 10 ? ' inbox" tabindex="0" role="region" aria-label="' + esc(t('Who sent today')) : '') + '">' + P.map(fmAgent).join('') + '</div>' + weekLine() + '</section>';
    }
    /* one dot a sales agent; the team that needs help first (a test team last) */
    function fmTeams(P) {
      var L = B.monthTeams.map(function (x) { var l = P.filter(function (p) { return p.team === x.id; }), n = fmCount(l); n.x = x; n.N = l.length; n.test = /test/i.test(x.name) ? 1 : 0; return n; })
        .sort(function (a, b) { return a.test - b.test || a.got / a.N - b.got / b.N || b.off - a.off || a.x.name.localeCompare(b.x.name); });
      return '<section class="card"><h2>' + t('Your teams') + ' <em>' + t('One dot is one sales agent') + '</em></h2><div class="rows">' + L.map(function (n) {
        var dots = '', i; for (i = 0; i < n.N; i++) dots += '<i class="s-' + (i < n.got ? 'got' : i < n.got + n.wait ? 'wait' : 'off') + '"></i>';
        return '<button class="row fm-r fm-t" type="button" data-fmteam="' + esc(n.x.id) + '"><span class="nm">' + nm(n.x.name) + '</span><b class="tn' + (n.got ? '' : ' z') + '">' + t('{a} of {b}', { a: n.got, b: n.N }) + '</b><span class="sub">' + (n.off ? count(n.off, 'unstarted') : t('Everyone has started')) + '</span><span class="dots" aria-hidden="true">' + dots + '</span></button>';
      }).join('') + '</div></section>';
    }
    /* the first day a company was contacted, in days ago; 1e6 = before the entries on this page; null = never */
    function contactOf(c) {
      if (c.past && (c.past.n || c.past.step || c.past.visit !== null)) return 1e6;
      return c.ev.reduce(function (m, e) { return /^(offer|orientation|workshop|meeting|reservation|contract)$/.test(e.k) && (m === null || e.d > m) ? e.d : m; }, null);
    }
    function fmPool() {
      var o = { got: 0, week: 0, first: null, left: [] };
      book.forEach(function (c) {
        var d = contactOf(c);
        if (d !== null) { o.got++; if (d <= WEEK0) o.week++; if (d < 1e6 && (o.first === null || d > o.first)) o.first = d; }
        else if (B.inPool(c.id)) o.left.push(c);
      });
      o.all = o.got + o.left.length;
      return o;
    }
    function fmBig(n) { return MM.iso(Math.round(n).toLocaleString('en-US')); }
    function fmCompanies(M) {
      var o = fmPool(), since = Math.max(o.first === null ? 0 : o.first, M.first || 0);
      if (!o.all) return '';
      return '<section class="card"><h2>' + t('Companies contacted') + (o.got ? ' <em>' + t('since {date}', { date: fmt(since) }) + '</em>' : '') + '</h2><div class="fm-co"><b>' + fmBig(o.got) + '</b><span>' + t('of {x}', { x: o.all === 1 || o.all === 2 ? count(o.all, 'company') : AR ? fmBig(o.all) + ' ' + NOUN.company[o.all % 100 >= 3 && o.all % 100 <= 10 ? 4 : 5] : fmBig(o.all) + ' ' + NOUN.company[1] }) +
        (o.week && since > WEEK0 ? ' · ' + t('{n} new this week', { n: fmBig(o.week) }) : '') + '</span></div><div class="fm-meter" aria-hidden="true"><i style="width:' + Math.max(o.got ? 1.5 : 0, o.got / o.all * 100).toFixed(1) + '%"></i></div>' +
        (o.left.length ? '<button class="go" type="button" data-fmlist="1"><span>' + t('Not contacted yet') + '</span><b>' + fmBig(o.left.length) + '</b></button>' : '') + '</section>';
    }
    /* the companies nobody has contacted. Where companies are given to sales agents, each says whose it is and the chips choose
       (one above the managers chooses a team). A long list is drawn a part at a time, in its own window. */
    function openFmList() {
      var o = fmPool(), key = function (m) { return B.monthTeams ? B.teamOf(m) : m; }, by = {}, given = 0, names;
      fmRest = o.left.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
      fmRest.forEach(function (c) { var s = B.servers(c.id), had = {}; if (s.length) given++; s.forEach(function (m) { var k = key(m); if (!had[k]) { had[k] = 1; by[k] = (by[k] || 0) + 1; } }); });
      names = given * 2 < fmRest.length ? [] : B.monthTeams ? B.monthTeams.map(function (x) { return [x.id, x.name]; }) : TEAM.slice(0, OWN).map(function (p, i) { return [String(i), p.name]; });
      names = names.filter(function (x) { return by[x[0]]; });
      fmL = { who: 'all', q: '' };
      showSheet('<div><h3>' + t('Not contacted yet') + '</h3><p class="role">' + t('{a} of {b} companies.', { a: fmBig(fmRest.length), b: fmBig(o.all) }) + ' ' + t('Contacted = an offer sent to it by name, a visit or a meeting. A broadcast does not count.') + '</p></div>' +
        '<input class="search" id="fmQ" type="search" autocomplete="off" placeholder="' + esc(t('Search a company')) + '" aria-label="' + esc(t('Search a company')) + '">' +
        (names.length > 1 ? '<div class="chips slide">' + [['all', t('All'), fmRest.length]].concat(names.map(function (x) { return [x[0], x[1], by[x[0]]]; })).map(function (x) { return '<button class="chip" type="button" data-fmwho="' + esc(x[0]) + '" aria-pressed="' + (x[0] === 'all') + '">' + nm(x[1]) + ' ' + x[2] + '</button>'; }).join('') + '</div>' : '') +
        '<div id="fmBox"></div>');
      fmListDraw();
    }
    function fmListDraw() {
      var box = $('fmBox'), list = fmRest, found, keep, win; if (!box) return;
      if (fmL.who !== 'all') list = list.filter(function (c) { return B.servers(c.id).some(function (m) { return String(B.monthTeams ? B.teamOf(m) : m) === fmL.who; }); });
      found = MM.nameFind(list, fmL.q, function (c) { return c.name; });
      if (found) { keep = {}; found.forEach(function (x) { keep[x.item.id] = 1; }); list = list.filter(function (c) { return keep[c.id]; }); }
      var row = function (c) { var s = B.servers(c.id); return '<button class="row fm-r" type="button" data-c="' + c.id + '"><span class="nm">' + nm(c.name) + '</span>' + (s.length ? '<span class="sub">' + s.map(function (m) { return nm(TEAM[m].name); }).join(AR ? '، ' : ', ') + '</span>' : '') + '</button>'; };
      box.innerHTML = list.length ? '<div class="rows inbox" tabindex="0" role="region" aria-label="' + esc(t('Not contacted yet')) + '">' + list.slice(0, 60).map(row).join('') + '</div>' : '<p class="note">' + t('No company matches.') + '</p>';
      win = box.firstChild;
      win.addEventListener('scroll', function () { var from = win.children.length; if (from < list.length && win.scrollTop + win.clientHeight > win.scrollHeight - 240) win.insertAdjacentHTML('beforeend', list.slice(from, from + 60).map(row).join('')); });
    }
    /* ---- the offers with no result yet ---- */
    function fmWaits(e) {
      return e.k === 'offer' && e.c !== null && e.c !== undefined && !e.wait && (MY ? e.m === ME : e.m < OWN) && e.d >= ASK_FROM && e.came !== 'nothing' && !(followedUp(e) !== null && followedUp(e) < ASK_AGAIN) && !cameOf(e).length;
    }
    function wantsOf(team) { return events.filter(function (e) { return fmWaits(e) && (!team || B.teamOf(e.m) === team); }).sort(function (a, b) { return b.d - a.d || a.t - b.t; }); }
    function agoText(n) { return t('{n} ago', { n: count(n, 'day') }); }
    function wantRow(from) {
      return function (e) {
        return '<button class="row fm-r" type="button" data-e="' + esc(e.id) + '"' + (from === undefined ? '' : ' data-fw="' + esc(from) + '"') + '><span class="nm">' + nm(book[e.c].name) + '</span><span class="sub">' + [e.u ? nm(prod(e.p) + ' ' + e.u) : prod(e.p), MY ? '' : nm(TEAM[e.m].name)].filter(Boolean).join(' · ') + '</span><span class="r"><span class="age">' + agoText(e.d) + '</span></span></button>';
      };
    }
    function fmWants() {
      if (MY && !B.answer) return '';
      var l = wantsOf(), rows; if (!l.length) return '';
      if (B.monthTeams && !MY) {
        rows = B.monthTeams.map(function (x) { return { x: x, l: l.filter(function (e) { return B.teamOf(e.m) === x.id; }) }; }).filter(function (r) { return r.l.length; }).sort(function (a, b) { return b.l.length - a.l.length || b.l[0].d - a.l[0].d; })
          .map(function (r) { return '<button class="row fm-r" type="button" data-fmwants="' + esc(r.x.id) + '"><span class="nm">' + t('{name}’s team', { name: nm(r.x.name) }) + '</span><span class="sub">' + t('Oldest {n} ago', { n: count(r.l[0].d, 'day') }) + '</span><span class="r"><b>' + r.l.length + '</b></span></button>'; }).join('');
      } else rows = l.slice(0, 3).map(wantRow()).join('');
      return '<section class="card" id="fmWants"><h2>' + t('Special requests with no result yet') + '</h2><div class="rows">' + rows + '</div>' + (l.length > 3 && !(B.monthTeams && !MY) ? '<button class="go" type="button" data-fmwants=""><span>' + t('See all') + '</span><b>' + l.length + '</b></button>' : '') + '</section>';
    }
    function openWants(team) {
      var l = wantsOf(team);
      showSheet('<div><h3>' + t('Special requests with no result yet') + '</h3><p class="role">' + count(l.length, 'special') + ' · ' + t('oldest first') + '</p></div><div class="rows">' + l.map(wantRow(team || '')).join('') + '</div>');
    }
    function cameText(e) { var g = cameOf(e)[0]; return g ? KIND[g.k] + ' · ' + fmt(g.d) : e.came ? CAME[e.came] + ' · ' + fmt(e.cameD) : t('No answer yet'); }
    /* how many days ago the sales agent last followed it up: said "Still talking", or wrote a comment; null = never */
    function followedUp(e) { var d = e.came === 'talking' ? [e.cameD] : []; (e.notes || []).forEach(function (x) { d.push(x.d); }); return d.length ? Math.min.apply(null, d) : null; }
    /* THE COMMENT (Muhanad, 24 Dec 2026: "sometimes the answer is vague, so we can have maybe a comment section that can be filled by
       the sales agent in the developer company"). On a special request only: a general broadcast is the normal work of every day
       and nobody is asked about it (his word the same day). The request's own sales agent writes; his leaders read. */
    function noteBox(e) {
      var write = MY && !!B.answer && e.m === ME, l = (e.notes || []).slice().reverse();
      if (e.k !== 'offer' || e.c === null || e.c === undefined || e.wait || (!write && !l.length)) return '';
      return '<p class="sec">' + (write ? t('Comment') : t('Comments by the sales agent')) + '</p>' + (l.length ? '<div class="fm-notes">' + l.map(function (x) { return '<p><b>' + fmt(x.d) + '</b><span dir="auto">' + esc(x.t) + '</span></p>'; }).join('') + '</div>' : '') +
        (write ? '<div class="form"><div class="fld"><textarea id="fmNote" rows="2" maxlength="300" dir="auto" aria-label="' + esc(t('Comment')) + '" placeholder="' + esc(t('What did the company say?')) + '"></textarea></div><button class="btn ghost" type="button" data-ans="" data-of="' + esc(e.id) + '">' + t('Save the comment') + '</button><p class="note bad" id="fmErr2" hidden></p><p class="note">' + t('Your manager reads it here.') + '</p></div>' : '');
    }
    function typedNote() { var n = $('fmNote'); return n ? n.value.replace(/\s+/g, ' ').trim() : ''; }
    function ansBtn(e, word) { return '<button class="btn ghost" type="button" data-ans="' + word + '" data-of="' + esc(e.id) + '">' + CAME[word] + '</button>'; }
    /* said, saved, and back to the list he came from while anything is left on it */
    function answerOffer(b) {
      var all = document.querySelectorAll('#sheet [data-ans],#sheet [data-came]'), word = b.dataset.ans || null, note = typedNote(), came = b.dataset.came, lock = function (v) { [].forEach.call(all, function (x) { x.disabled = v; }); b.classList.toggle('busy', v); };
      if (b.disabled || !B.answer) return;
      if (!word && !note) { if ($('fmErr2')) { $('fmErr2').hidden = false; $('fmErr2').textContent = t('Write the comment first.'); } return; }
      lock(true);
      B.answer(b.dataset.of, word, note).then(function () {
        load(); refresh(); compute(); draw(true);
        if (came) { recordFrom(b.dataset.of, came); return; }
        if (fmFrom !== null && wantsOf(fmFrom).length) openWants(fmFrom); else closeSheet();
        toast(!word ? t('Comment saved.') : word === 'talking' ? t('Saved: still talking. The question comes back in 7 days.') : t('Saved: nothing came of it.'));
      }, function (x) {
        var m = String((x && x.message) || ''), n = (!word && $('fmErr2')) || $('fmErr') || $('fmErr2'); lock(false);
        if (n) { n.hidden = false; n.textContent = m === 'offline' ? t('No connection. This was not saved. Try again when you are online.') : m === 'MM_NO_SUCH_ENTRY' ? t('This entry is no longer there. Open the page again.') : m === 'MM_NOT_SIGNED_IN' ? t('You are signed out. Sign in again.') : t('This could not be saved. Try again.'); }
      });
    }
    function fmScope() { return chosenTeam() ? nm(chosenTeam().name) : B.everyTeam ? t('every team') : t('your team only'); }
    function fmTeamTap(id) { setScope(id); }     /* a team: its own page, as "Whose activity?" opens it */
    function startPage() {
      var M = firstMonth(), P = fmPeople(), many = !!B.monthTeams;
      return head(many ? t('Your teams') : t('Your team'), '<b>' + (M.day ? t('First month · day {a} of {b}', { a: M.day, b: M.of }) : t('First month')) + '</b> · ' + (M.day ? fmScope() : t('it starts with the first offer'))) +
        fmTop(P, M) + (many ? fmTeams(P) : fmAgents(P)) + cardSent() + fmCompanies(M) + fmWants();
    }

    var SCREENS = {
      /* a salesperson's one page of figures: sales, the six tiles, his companies, what he entered */
      /* build 186: the new My activity (my186 above); the old one was: head + cardSales + tiles + cardDeck + cardEntered */
      my: function () { return my186(); },
      /* SHORT ON PURPOSE: the gauge first, the tiles (six on a day since build 139, see tiles()), two short lists. Everything else is one tap away. */
      home: function () {
        if (startOn()) return startPage();
        return A.single ? head(t('Your team')) + noTeam() + cardHeroDay() + cardSent() + tiles() + cardDuty() + cardTeamShort()
                        : head(t('Your companies')) + noTeam() + cardHeroBook() + cardSent() + tiles() + cardMovement() + cardDeck() + (ADM ? cardIdle() : '') + cardTeamShort();
      },
      companies: function () {
        var fs = [['all', t('All'), book.length]].concat(ORDER.map(function (k) { return [k, STATE[k], count4[k]]; })).concat([['effective', t('Effective'), A.effective], ['nomeet', t('No meeting yet'), noMeetCount()], ['fresh', t('New'), A.fresh.length]]).concat(A.changed.length ? [['changed', t('Changed'), A.changed.length]] : []);
        return head(t('Companies')) + cardLook() + cardSalesByCompany() + '<input class="search" id="q" type="search" placeholder="' + esc(t('Search a company')) + '" value="' + esc(look.query) + '" aria-label="' + esc(t('Search a company')) + '">' +
          '<div class="chips slide">' + fs.map(function (f) { return '<button class="chip" type="button" data-f="' + f[0] + '" aria-pressed="' + (look.filter === f[0]) + '">' + f[1] + ' ' + f[2] + '</button>'; }).join('') + '</div>' +
          '<section class="card" id="clist">' + companyList() + '</section>';
      },
      team: function () {
        var n = A.tot;
        return head(t('Team')) + cardTeamSales() + cardWeek() + cardTeam() + cardBefore243() + cardSentLink() + cardDeals() + cardDirect() + cardFeed();
      },
      /* build 230 (Muhanad, 7 Dec 2026: "calmer Analysis tab"): two doors, not twelve rows and one per sales agent.
         Make a report holds every report the rows offered (ABOUT); Compare puts sales agents side by side. */
      analysis: function () {
        return head(t('Quick analysis')) +
          '<section class="card door230"><h2>' + (ADM ? t('Team reports') : t('Make a report')) + ' <em>' + periodName() + '</em></h2><p class="note">' + t('Choose what it is about and what it holds. You see it before the file is made.') + '</p>' +
            '<button class="btn" type="button" data-rp="team">' + svg('dl') + (ADM ? t('Make a team report') : t('Make a report')) + '</button></section>' +
          (A.people.length > 1 ? '<section class="card door230"><h2>' + t('Compare sales agents') + '</h2><p class="note">' + t('Two to four side by side: sales, active and effective companies, and the work behind them.') + '</p>' +
            '<button class="btn ghost" type="button" data-cmp="">' + t('Compare sales agents') + '</button></section>' : '') +
          /* ELIWAH BUILD 19 (his word, 12 Dec 2026: "the inventory download for the admin and managers"): the admin has it on
             her page (Main Marks js/admin.js); a manager here. Every available unit, as the app reads it now (js/mm/invexport.js). */
          (!ADM && !MY && MM.invExport && MM.invExport.projects().length ? '<section class="card door230"><h2>' + t('The inventory') + '</h2><p class="note">' + t('Every available unit of every project, read from the live lists now, as one Excel file.') + '</p>' +
            '<button class="btn ghost" type="button" data-inv="1">' + svg('dl') + t('Download the inventory') + '</button></section>' : '');
      },
      profile: function () {
        if (MY) return profileMy();
        var ini = MGR.name.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
        var fact = function (f) { return '<div><span>' + f[0] + '</span><b>' + f[1] + '</b></div>'; };
        /* on the store a code, and the director he reports to, are shown when the admin has set them */
        return '<section class="card wide">' + swap() + '<div class="me"><div class="av">' + esc(ini) + '</div><div><h1>' + esc(MGR.name) + '</h1><p>' + title(MGR.title) + (MGR.code ? ' · ' + nm(MGR.code) : '') + '</p></div></div></section>' +
          '<section class="card"><h2>' + t('Your account') + '</h2><div class="facts">' +
            [[t('Developer'), 'Eliwah Group'], [t('Projects'), ((window.ELI_CONFIG && ELI_CONFIG.projects) || []).filter(function (p) { return !p.soon; }).map(function (p) { return p.name; }).join(', ')], MGR.reportsTo ? [t('Reports to'), nm(MGR.reportsTo) + (AR ? '، ' : ', ') + title(MGR.reportsTitle)] : null, [t('Your team'), count(OWN, 'salesperson')], [t('Brokerage companies'), t('{n}, open to every team', { n: book.length })], [t('What you see'), B.everyTeam ? t('Every team’s activity') : t('Your team’s activity only')]].filter(Boolean).map(fact).join('') + '</div></section>' +
          '<section class="card"><h2>' + t('Your team') + '</h2>' + (OWN ? '<div class="rows">' + TEAM.slice(0, OWN).map(function (p, i) { return '<button class="row" type="button" data-m="' + i + '"><span class="nm">' + esc(p.name) + '</span><span class="val code">' + esc(p.code) + '</span><span class="sub">' + title(p.title) + '</span></button>'; }).join('') + '</div>' : noTeam(true)) + '</section>' +
          '<section class="card"><h2>' + t('What the words mean') + '</h2><dl class="defs">' +
            [['active', STATE.active, t('Asked your team for an offer in the last two weeks.')], ['quiet', STATE.quiet, t('Was asking, then nothing for two weeks. The early warning.')], ['inactive', STATE.inactive, t('No request to your team for a month.')], ['never', STATE.never, t('Has not asked your team for an offer yet.')],
              ['ink', t('Effective'), t('Brought at least one meeting in the dates shown.')], ['ink', t('Special request'), t('An offer a company asked for. A broadcast is an offer sent to no one in particular.')],
              ['ink', t('Cancelled reservation'), t('A reservation that was withdrawn. It is kept in the history with its date and reason, and counted apart.')],
              ['ink', t('Orientation'), t('A visit to a brokerage company to present the project. It led to a request when the company asked within 7 business days.')], ['ink', t('Workshop'), t('A working session at a company that asks a lot and has brought no meeting. It led to a meeting when one followed within 14 business days.')],
              ['ink', t('The ladder'), t('How far a company has ever got with your team: asked, brought a meeting, reserved, signed. A company stands on the highest step it has reached.')]].map(function (d) { return '<div><i class="s-' + d[0] + '"></i><dt>' + d[1] + '</dt><dd>' + d[2] + '</dd></div>'; }).join('') + '</dl></section>' +
          '<section class="card"><h2>' + t('Settings') + '</h2><div class="facts"><div><span>' + t('Language') + '</span><b><span class="chips"><button class="chip" type="button" data-lang="en" lang="en" aria-pressed="' + !AR + '">English</button><button class="chip" type="button" data-lang="ar" lang="ar" aria-pressed="' + AR + '">العربية</button></span></b></div>' + fact([t('Opens on'), t('Today')]) + '</div>' +
            (B.recorded() ? '<button class="btn ghost" type="button" id="wipe">' + t('Clear what was recorded in this demo') + '</button>' : '') +
            (B.demo ? '' : '<a class="btn ghost" href="login.html?change=1&next=' + (MY ? 'my.html' : 'manager.html') + '">' + t('Change password') + '</a>') +
            '<button class="btn ghost" type="button" id="out">' + t('Sign out') + '</button></section>' +
          '<p class="note center">' + t(B.demo ? 'Eliwah Group · manager view · demo figures' : 'Eliwah Group · Team Pulse') + '</p>';
      }
    };

    /* ---- drawing ---------------------------------------------------------- */
    /* build 220: the admin page draws itself and calls mounted() */
    function mounted(keep) {
      var scr = $('scr');
      [].forEach.call(scr.querySelectorAll('.chips.slide'), function (r) { chipSeen(r); });
      if (!keep) countUp(scr);
      deckInit('deck'); deckInit('mv'); listInit();
    }
    function draw(keep) {
      if (ADM) {
        var was = keep ? [].map.call($('scr').querySelectorAll('.chips.slide'), function (r) { return r.scrollLeft; }) : [];
        H.draw(!!keep);
        [].forEach.call($('scr').querySelectorAll('.chips.slide'), function (r, i) { if (was[i]) { r.scrollLeft = was[i]; chipSeen(r); } });
        return;
      }
      /* build 132: under the pulse the page is built still, and rises when the dial lifts (pulse.enter) */
      var scr = $('scr'), y = window.scrollY, hush = !keep && pulse.building;
      /* a page drawn again in place keeps each sliding row of chips where he left it */
      var slid = keep ? [].map.call(scr.querySelectorAll('.chips.slide'), function (r) { return r.scrollLeft; }) : [];
      scr.className = 'scr' + (keep || hush ? '' : ' in');
      scr.innerHTML = SCREENS[look.tab]();
      [].forEach.call(scr.querySelectorAll('.chips.slide'), function (r, i) { if (slid[i]) r.scrollLeft = slid[i]; chipSeen(r); });
      [].forEach.call(scr.children, function (el, i) { el.style.setProperty('--i', i); });
      window.scrollTo(0, keep ? y : 0);
      if (hush) pulse.enter = function () { scr.classList.add('in'); countUp(scr); };
      else if (!keep) countUp(scr);
      deckInit('deck'); deckInit('mv'); listInit();
      /* build 198: a director and the CCO record nothing (the store refuses them, mm_record): no plus */
      $('fab').hidden = look.tab === 'profile' || (!MY && !B.add);
      [].forEach.call($('tab').children, function (b) { if (b.dataset.t === look.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      try { history.replaceState(null, '', '#' + look.tab); } catch (e) { /* the tab is simply not remembered */ }
    }
    function countUp(root) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      [].forEach.call(root.querySelectorAll('[data-n]'), function (el) {
        /* data-dec: a figure with decimals (EGP 76.7M) counts up with them */
        var to = +el.dataset.n, dec = +el.dataset.dec || 0, wait = +el.dataset.wait || 0, t0 = null;
        function step(now) { if (!t0) t0 = now; var k = Math.min(1, (now - t0) / 750), v = to * (1 - Math.pow(1 - k, 3)); el.textContent = dec ? v.toFixed(dec) : Math.round(v); if (k < 1) requestAnimationFrame(step); }
        /* the timer is the floor: a background tab runs no animation frames, and must not be left on 0 */
        function go() { requestAnimationFrame(step); setTimeout(function () { el.textContent = el.dataset.n; }, 900); }
        /* build 143, data-wait: a figure that is shown only after its drawing (Team sales) counts up then */
        el.textContent = '0'; if (wait) setTimeout(go, wait); else go();
      });
    }
    var opener = null;
    function showSheet(html) {
      if (ADM) { H.sheet(html); return; }
      if (!$('sheet').classList.contains('on')) opener = document.activeElement;
      $('sheet').innerHTML = '<span class="grab"></span><button class="x" id="closeSheet" type="button" aria-label="' + esc(t('Close')) + '">✕</button>' + html;
      $('sheet').scrollTop = 0;
      $('sheet').classList.add('on'); $('veil').classList.add('on');
      document.documentElement.classList.add('is-locked');
      $('closeSheet').addEventListener('click', closeSheet);
    }
    function closeSheet() {
      closeGlass();
      if (ADM) { H.shut(); return; }
      if (!$('sheet').classList.contains('on')) return;
      $('sheet').classList.remove('on'); $('veil').classList.remove('on');
      document.documentElement.classList.remove('is-locked');
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    }
    var toastT;
    function toast(msg) { if (ADM) return H.toast(msg); var n = $('toast'); n.textContent = msg; n.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { n.classList.remove('on'); }, 3200); }
    /* every download comes as two files: the PDF report to read and send, the Excel file to work on */
    /* A REPORT IS A PDF (Muhanad, 2026-10-06): the PDF is the button; the Excel sheet is something to ask for. */
    function dlBtn(key, label) {
      return '<div class="dlpair"><button class="btn" type="button" data-dl="' + key + '" data-as="pdf">' + svg('dl') + label + '</button><button class="also" type="button" data-dl="' + key + '" data-as="xlsx">' + t('Also as an Excel sheet') + '</button></div>';
    }
    function dlRow(key, name, sub) {
      return '<div class="dl"><b>' + name + '</b><span>' + sub + ' · <button class="also" type="button" data-dl="' + key + '" data-as="xlsx">' + t('Excel sheet') + '</button></span><span class="dlb"><button type="button" data-dl="' + key + '" data-as="pdf">' + t('PDF report') + '</button></span></div>';
    }

    /* ---- the sheets --------------------------------------------------------- */
    function openCompany(id) {
      var c = book[id]; if (!c) return;
      var mine = events.filter(function (e) { return e.c === id && inP(e); }), n = A.byC[id];
      var who = distinct(mine, 'm').map(function (m) { return { m: m, n: mine.filter(function (e) { return e.m === m && e.k === 'offer'; }).length }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
      var prods = {}; mine.forEach(function (e) { if (e.k === 'offer') prods[e.p] = (prods[e.p] || 0) + 1; });
      /* build 143: a column of the company's chart opens to that week with the company, as a sales agent's does
         (Muhanad, 2026-10-12: "make it in the company chart as well"): every entry of the week, each named by
         its kind and, for a manager, by who it was */
      var CW = companyWeeks(id, true), cols = spanCols();
      GB.c = { label: c.name, head: nm(c.name), who: '', kinds: true, c: CW };
      showSheet('<div><h3>' + esc(c.name) + '</h3><p class="role">' + pill(c.state, true) + ' · ' + ago(c) + (c.first !== null ? ' · ' + t('first asked {date}', { date: fmt(c.first) }) : '') + '</p></div>' +
        (ADM ? '<button class="btn" type="button" data-rp-from="company:' + esc(B.keyOf(id)) + '">' + t('Make its report') + '</button>' : '') +
        '<p class="sec">' + (!cols ? (MY ? t('Requests to you · 12 weeks') : t('Requests to your team · 12 weeks')) : (MY ? t('Requests to you') : t('Requests to your team')) + ' · ' + spanName(cols)) + '</p>' + bars(CW, '', 'c') +
        (c.ev.some(isVisit) ? '<p class="note">' + t('{o} orientation · {w} workshop, in the week it took place.', { o: '<b>' + KIND.orientation.charAt(0) + '</b>', w: '<b>' + KIND.workshop.charAt(0) + '</b>' }) + '</p>' : '') +
        '<p class="sec">' + rangeText() + '</p>' + (ADM ? kv([[n.special, t('Special requests')], [n.orientation, t('Orientations')], [n.workshop, t('Workshops')], [n.meeting, t('Meetings')]]) + kv([[n.reservation, t('Reservations')], [n.contract, t('Contracts')], [mil(n.value), t('EGP M')]]) : kv([[n.special, t('Requests')], [n.meeting, t('Meetings')], [n.reservation, t('Reservations')], [n.contract, t('Contracts')]])) +
        (n.cancel ? '<p class="note"><b>' + t('{x} cancelled', { x: count(n.cancel, 'reservation') }) + '</b> ' + t('in these dates.') + '</p>' : '') +
        /* on a salesperson's page every row is his own, so "who in your team" is left out */
        (mine.length ? (MY ? '' : (who.length ? '<p class="sec">' + t('Who in your team') + '</p>' : '') + '<div class="who">' + who.map(function (x) { return '<div><span>' + esc(TEAM[x.m].name) + '</span><b>' + x.n + '</b></div>'; }).join('') + '</div>') +
          (Object.keys(prods).length ? '<p class="sec">' + t('Asks for') + '</p><div class="tags">' + Object.keys(prods).map(function (p) { return '<span>' + prod(p) + ' · ' + prods[p] + '</span>'; }).join('') + '</div>' : '') +
          '<p class="sec">' + (MY ? t('Latest with you') : t('Latest with your team')) + '</p>' + feed(mine.slice().sort(newest).slice(0, 5), !MY)
          : '<p class="note">' + (MY ? t('No activity with you in these dates.') : t('No activity with your team in these dates.')) + '</p>' +
            /* the company that needs a call must still carry a name: whoever handled it before (playbook 01) */
            (c.who12.length && !MY ? '<p class="sec">' + t('Who in your team, so far') + '</p><div class="who">' + c.who12.map(function (x) { return '<div><span>' + esc(TEAM[x.m].name) + '</span><b>' + x.n + '</b></div>'; }).join('') + '</div>' : '')) +
        pre243(id) +
        /* Round 1: its story is told from its first day; the entries older than this page's are read when its page opens */
        (c.past && B.olderOf ? '<p class="sec" id="tale1" data-of="' + id + '">' + t('Reading the older entries…') + '</p>' : storyOf(c)) +
        (MY ? '<button class="btn ghost" type="button" data-rec="' + id + '">' + t('Record something with this company') + '</button>' : ADM ? H.history(B.keyOf(id)) : dlBtn('company:' + id, t('Download this company’s history'))));
      if (c.past && B.olderOf) wholeStory(id);
    }
    /* one company's older entries, then its page again, if it is still the one in front */
    function wholeStory(id) {
      B.olderOf(id).then(function () { load(); refresh(); compute(); if ($('tale1') && $('tale1').dataset.of === String(id)) { var y = $('sheet').scrollTop; openCompany(id); $('sheet').scrollTop = y; } },
        function () { if ($('tale1') && $('tale1').dataset.of === String(id)) $('tale1').textContent = t('The older entries could not be read. Check the signal and try again.'); });
    }
    /* ---- BUILD 47 ------------------------------------------------------- */
    /* rows to read and not to tap: the page may show them and change nothing in them */
    function still243(list) { return feed(list, true).replace(/ class="tap" role="button" tabindex="0" data-e="[^"]*"/g, ''); }
    function mgName(e) { return B.nameOf && B.nameOf(e.boss); }
    function pre243(id) {
      var l = (PRE[id] || []).slice().sort(newest), n = tally(l), older = B.prePast ? B.prePast(id) : 0, by = {}; if (!l.length && !older) return '';
      l.forEach(function (e) { var k = mgName(e); if (k) by[k] = 1; });
      return '<p class="sec">' + t('Before your team') + '</p><p class="note">' + (Object.keys(by).length ? t('Made with {name}. Not in your figures.', { name: nm(Object.keys(by).join(AR ? '، ' : ', ')) }) : t('Not in your figures.')) + '</p>' +
        kv([[n.special + older, t('Requests')], [n.meeting, t('Meetings')], [n.reservation, t('Reservations')], [n.contract, t('Contracts')]]) + (l.length ? still243(l.slice(0, 5)) : '') + (l.length > 5 ? '<p class="note">' + t('{n} more', { n: l.length - 5 }) + '</p>' : '');
    }
    /* his agent's work before the move, on the agent's own page */
    function prePerson243(id) {
      var l = preAll.filter(function (e) { return e.m === id || e.m2 === id; }), by = {}; if (!l.length) return '';
      l.forEach(function (e) { var k = mgName(e); if (k) by[k] = 1; });
      return '<p class="sec">' + t('Before your team') + '</p><div class="who"><div><span>' + (Object.keys(by).length ? t('With {name}', { name: nm(Object.keys(by).join(AR ? '، ' : ', ')) }) : '') + ' <small>· ' + span243(l) + '</small></span><b>' + l.length + '</b></div></div><p class="note">' + t('Not in the figures above. Open a company to read them.') + '</p>';
    }
    function span243(l) { var a = l.reduce(function (m, e) { return Math.max(m, e.d); }, 0), b = l.reduce(function (m, e) { return Math.min(m, e.d); }, 1e6); return a === b ? fmt(a) : fmt(a) + ' – ' + fmt(b); }
    /* above the managers: one agent's work, manager by manager, the newest manager first; nothing when there was only one */
    function managers243(id, list) {
      var by = {}; if (!(ADM || B.teams)) return [];
      list.forEach(function (e) { if (e.boss === undefined) return; var k = e.boss || '-'; (by[k] || (by[k] = [])).push(e); });
      var ks = Object.keys(by); if (ks.length < 2) return [];
      return ks.map(function (k) { return { name: k === '-' ? '' : B.nameOf(k), l: by[k], n: tally(by[k], id), last: by[k].reduce(function (m, e) { return Math.min(m, e.d); }, 1e6) }; }).sort(function (a, b) { return a.last - b.last; });
    }
    function withName243(g) { return g.name ? t('With {name}', { name: nm(g.name) }) : t('With no manager'); }
    function managersBox243(id, list) {
      list = list.concat((B.directs || []).filter(function (e) { return e.m === id; }));
      var G = managers243(id, list); if (!G.length) return '';
      return '<p class="sec">' + t('With each manager') + '</p><div class="who">' + G.map(function (g) { return '<div><span>' + withName243(g) + ' <small>· ' + span243(g.l) + '</small><br><small>' + [count(g.n.special, 'special'), count(g.n.broadcast, 'broadcast'), count(g.n.meeting, 'meeting')].concat(g.n.value ? [money(g.n.value)] : []).join(' · ') + '</small></span><b>' + g.l.length + '</b></div>'; }).join('') + '</div>';
    }
    /* THE CARD "WORKED WITH YOUR TEAM BEFORE": one row an agent; it opens to the companies, and who has each one now */
    function rowsOf243(id) { return events.concat(B.directs || []).filter(function (e) { return !e.wait && (e.m === id || e.m2 === id); }); }
    function comps243(l) { var by = {}; l.forEach(function (e) { if (e.c !== null && e.c !== undefined) (by[e.c] || (by[e.c] = [])).push(e); }); return Object.keys(by).map(function (c) { return { c: book[c], l: by[c], n: tally(by[c]), last: by[c].reduce(function (m, e) { return Math.min(m, e.d); }, 1e6) }; }).sort(function (a, b) { return b.n.special - a.n.special || a.last - b.last || a.c.name.localeCompare(b.c.name); }); }
    function until243(id) { var d = B.leftOn ? B.leftOn(id) : null; return d === null ? rowsOf243(id).reduce(function (m, e) { return Math.min(m, e.d); }, 1e6) : d; }
    function dateY(ago) { return fmt(ago) + ' ' + B.dateOf(ago).getFullYear(); }
    function now243(c, who) {
      var l = B.nowWith ? B.nowWith(c.id) : null;
      return l === null ? '' : !l.length ? t('Open to everyone') : l.indexOf(who) !== -1 && l.length === 1 ? t('Went with {name}', { name: TEAM[who].name.split(' ')[0] }) : t('Now with {name}', { name: l.map(function (i) { return TEAM[i].name; }).join(AR ? '، ' : ', ') });
    }
    function cardBefore243() {
      if (MY || !A.former || !A.former.length) return '';
      return '<section class="card" id="was243"><h2>' + t('Worked with your team before') + '</h2><div class="rows">' + A.former.slice().sort(function (a, b) { return until243(a.id) - until243(b.id) || a.name.localeCompare(b.name); }).map(function (p) {
        var k = comps243(rowsOf243(p.id)).length;
        return '<button class="row" type="button" data-was="' + p.id + '"><span class="nm">' + nm(p.name) + '</span><span class="val">' + k + '<small>' + (k === 1 ? t('company') : t('companies')) + '</small></span><span class="sub">' + t('With your team until {date}', { date: dateY(until243(p.id)) }) + '</span></button>';
      }).join('') + '</div></section>';
    }
    function openBefore243(id) {
      if (B.older) { toast(t('Reading the older entries…')); B.older().then(function () { SPAN = B.span; load(); refresh(); compute(); openBefore243(id); }, function () { toast(t('The older entries could not be read. Check the signal and try again.')); }); return; }
      var p = TEAM[id], l = rowsOf243(id), n = tally(l, id), cs = comps243(l); if (!p) return;
      showSheet('<div><h3>' + nm(p.name) + '</h3><p class="role">' + t('With your team until {date}', { date: dateY(until243(id)) }) + '</p></div>' +
        kv([[n.special, t('Special requests')], [n.broadcast, t('Broadcasts')], [cs.length, t('Companies')]]) + kv([[n.meeting, t('Meetings')], [n.reservation, t('Reservations')], [n.contract, t('Contracts')]]) +
        (n.value ? '<p class="note">' + t('{v} signed', { v: '<b>' + money(n.value) + '</b>' }) + '</p>' : '') + (n.direct ? '<p class="note">' + t('Direct clients') + ': <b>' + n.direct + '</b></p>' : '') +
        (cs.length ? '<p class="sec">' + t('How each company worked with you then') + '</p><div class="rows' + (cs.length > 6 ? ' inbox" tabindex="0" role="region" aria-label="' + esc(t('Companies')) : '') + '">' + cs.map(function (x) {
          var w = now243(x.c, id), bits = [x.n.meeting ? count(x.n.meeting, 'meeting') : '', x.n.reservation ? count(x.n.reservation, 'reservation') : '', x.n.contract ? count(x.n.contract, 'contract') : '', x.n.orientation + x.n.workshop ? count(x.n.orientation + x.n.workshop, 'visit') : ''].filter(Boolean);
          return '<button class="row was243" type="button" data-c="' + x.c.id + '"><span class="nm">' + nm(x.c.name) + '</span><span class="val">' + x.n.special + '<small>' + (x.n.special === 1 ? t('request') : t('requests')) + '</small></span><span class="sub">' + [t('last {date}', { date: fmt(x.last) })].concat(bits).join(' · ') + '</span>' + (w ? '<span class="now243">' + nm(w) + '</span>' : '') + '</button>'; }).join('') + '</div>' : '') +
        dlBtn('before:' + id, t('Make the report')));
    }
    /* its report: one agent's whole time with the team (before:<id>), or everyone who left, in the dates chosen (before) */
    function report243(arg) {
      var one = arg !== '', ids = one ? [+arg] : (A.former || []).map(function (p) { return p.id; }), l = [], rows = [], name = t('Worked with your team before'), n, rep, a, b;
      ids.forEach(function (id) { var mine = rowsOf243(id).filter(function (e) { return one || inP(e); }); l = l.concat(mine.filter(function (e) { return l.indexOf(e) === -1; }));
        comps243(mine).forEach(function (x) { rows.push([TEAM[id].name, x.c.name, x.n.special, x.n.orientation + x.n.workshop, x.n.meeting, x.n.reservation, x.n.contract, x.n.value, B.dateOf(x.last), now243(x.c, id)]); }); });
      if (!l.length) return null;
      n = tally(l, one ? ids[0] : undefined);
      var cols = [{ h: t('Sales agent'), w: 22 }, { h: t('Brokerage company'), w: 26 }, { h: t('Special requests'), w: 10, type: 'int' }, { h: t('Visits'), w: 9, type: 'int' }, { h: t('Meetings'), w: 11, type: 'int' }, { h: t('Reservations'), w: 13, type: 'int' }, { h: t('Contracts'), w: 11, type: 'int' }, { h: t('Sales, EGP'), w: 16, type: 'money' }, { h: t('Last entry'), w: 14, type: 'date' }, { h: t('Who has it today'), w: 26 }];
      var cut = function (r) { return one ? r.slice(1) : r; }, both = { excelOnly: true, title: t('Companies'), cols: cut(cols), rows: rows.map(cut) };
      var part = function (nm1, at, only) { var f = function (r) { return at.filter(function (i) { return !one || i; }).map(function (i) { return r[i]; }); }; return { pdfOnly: true, title: nm1, cols: f(cols), rows: (only ? rows.filter(only) : rows).map(f) }; };
      var top = {}; rows.forEach(function (r) { top[r[1]] = (top[r[1]] || 0) + r[2]; });
      var secs = [{ kicker: t('Companies'), title: t('How each company worked with you then'), text: [t('Only the time the sales agent was in your team. What came after is not in this report.')], notes: [],
        charts: rows.length ? [{ type: 'hbar', title: t('Special requests, by company'), rows: Object.keys(top).sort(function (x, y) { return top[y] - top[x]; }).slice(0, 10).map(function (k) { return [k, top[k], '', PAL.black]; }) }] : [],
        tables: rows.length ? [part(t('Companies'), [0, 1, 2, 3, 4, 8, 9])].concat(n.reservation || n.contract ? [part(t('Reservations and contracts'), [0, 1, 5, 6, 7], function (r) { return r[5] || r[6]; })] : [], [both]) : [] }, secLog(l, t('Every entry'))];
      rep = makeReport(one ? TEAM[ids[0]].name : name, one ? name : t('Sales agents'), t('{a} from {b}, {c} and {d}, while in your team.', { a: count(n.special, 'special'), b: count(Object.keys(top).length, 'company'), c: count(n.meeting, 'meeting'), d: count(n.contract, 'contract') }),
        tilesOf(n), secs, funnelChart(n));
      if (one) {   /* the whole time, whatever dates the page is on */
        a = l.reduce(function (m, e) { return Math.max(m, e.d); }, 0); b = l.reduce(function (m, e) { return Math.min(m, e.d); }, 1e6);
        rep.range = dateY(a) + (AR ? ' إلى ' : ' – ') + dateY(b); rep.en.range = fmtEn(a) + ' ' + B.dateOf(a).getFullYear() + ' – ' + fmtEn(b) + ' ' + B.dateOf(b).getFullYear();
        rep.subtitle = t('With your team until {date}', { date: dateY(until243(ids[0])) }); rep.meta[0][1] = rep.range; rep.labels.summary = t('While in your team');
      }
      return rep;
    }
    function openPerson(id) {
      var p = A.people.filter(function (x) { return x.id === id; })[0]; if (!p) return;
      var all = events.filter(function (e) { return e.m === id || e.m2 === id; }), mine = all.filter(inP), cols = spanCols();
      var split = mine.some(function (e) { return e.k === 'contract' && e.m2 !== undefined; });
      var w = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      all.forEach(function (e) { if (e.k === 'offer') w[11 - Math.min(11, Math.floor(e.d / 7))]++; });
      var comps = distinct(mine.filter(function (e) { return e.k === 'offer'; }), 'c').map(function (c) { return { c: book[c], n: mine.filter(function (e) { return e.c === c && e.k === 'offer'; }).length, m: mine.filter(function (e) { return e.c === c && e.k === 'meeting'; }).length }; }).sort(function (a, b) { return b.n - a.n; });
      var post = mine.filter(function (e) { return e.ch === 'post'; }).length, pdf = mine.filter(function (e) { return e.ch === 'pdf'; }).length;
      showSheet('<div><h3>' + esc(p.name) + '</h3><p class="role">' + title(p.title) + ' · ' + nm(p.code) + '</p></div>' +
        '<p class="sec">' + rangeText() + '</p>' +
        /* build 144 (Muhanad, 2026-10-15: "one meeting and three deals ... how come"): "Deals" added a reservation
           and the contract it became, so one sale counted twice and a week read 1 meeting, 3 deals. The steps are
           counted apart now, as on Home's tiles, and the money is his share: half of a split deal. */
        kv([[p.n.special, t('Special requests')], [p.n.broadcast, t('Broadcasts')], [p.companies, t('Companies')]]) +
        (ADM ? kv([[p.n.orientation, t('Orientations')], [p.n.workshop, t('Workshops')], [p.n.meeting, t('Meetings')]]) + kv([[p.n.reservation, t('Reservations')], [p.n.contract, t('Contracts')], [mil(p.n.value), t('EGP M')]]) : kv([[p.n.meeting, t('Meetings')], [p.n.reservation, t('Reservations')], [p.n.contract, t('Contracts')]])) +
        (p.n.value ? '<p class="note">' + (split ? t('{v} signed · a split deal counts half', { v: '<b>' + money(p.n.value) + '</b>' }) : t('{v} signed', { v: '<b>' + money(p.n.value) + '</b>' })) + '</p>' : '') +
        (p.n.cancel ? '<p class="note"><b>' + t('{x} cancelled', { x: count(p.n.cancel, 'reservation') }) + '</b> ' + t('in these dates.') + '</p>' : '') +
        (p.n.offers ? '<p class="note">' + t('Sent as {a} and {b}', { a: count(post, 'post'), b: count(pdf, 'pdf') }) + (p.last ? ' · ' + t('last activity {time}', { time: when(p.last) }) : '') + '</p>' : '<p class="note">' + t('No activity in these dates.') + '</p>') +
        '<p class="sec">' + (!cols ? t('Each week · 12 weeks') : (cols[0].day ? t('Each day') : cols[0].month ? t('Each month') : t('Each week')) + ' · ' + spanName(cols)) + ' <em>' + t('swipe, or tap a name') + '</em></p>' + personDeck(id) +
        (comps.length ? '<p class="sec">' + t('Companies in these dates') + '</p><div class="who">' + comps.slice(0, 6).map(function (x) { return '<div><span>' + esc(x.c.name) + ' <small>' + (x.m ? '· ' + count(x.m, 'meeting') : '') + '</small></span><b>' + x.n + '</b></div>'; }).join('') + (comps.length > 6 ? '<div><small>' + t('{n} more in the download.', { n: comps.length - 6 }) + '</small></div>' : '') + '</div>' : '') +
        (mine.length ? '<p class="sec">' + t('Latest activity') + '</p>' + feed(mine.slice().sort(newest).slice(0, 6), false) : '') +
        managersBox243(id, all) + prePerson243(id) +
        (A.people.length > 1 ? '<button class="btn ghost" type="button" data-cmp="' + id + '">' + t('Compare {name} with others', { name: esc(p.name.split(' ')[0]) }) + '</button>' : '') +   /* build 230 */
        dlBtn('person:' + id, t('Download {name}’s activity', { name: esc(p.name.split(' ')[0]) })));
      pdInit();
    }
    var TILE = { orientation: t('Orientations'), workshop: t('Workshops'), offers: t('Offers sent'), asked: t('Companies that asked'), deals: t('Reservations and contracts'), meeting: t('Meetings'), reservation: t('Reservations'), contract: t('Contracts') };
    function tileList(k) {
      if (k === 'orientation' || k === 'workshop') return A.visits.filter(function (x) { return x.e.k === k; });
      if (k === 'offers') return A.list.filter(function (e) { return e.k === 'offer'; }).sort(newest);
      if (k === 'asked') return A.asked.map(function (id) { return book[id]; }).sort(function (a, b) { return A.byC[b.id].special - A.byC[a.id].special; });
      if (k === 'deals') return A.deals;
      if (k === 'meeting') return A.list.filter(function (e) { return e.k === 'meeting'; }).sort(newest);
      return A.deals.filter(function (e) { return e.k === k || (k === 'reservation' && e.k === 'cancel'); });
    }
    function openTile(k) {
      var n = A.tot, list = tileList(k), body, none = '<p class="note">' + t('None recorded in these dates.') + '</p>';
      /* build 145, THE SPECIAL REQUESTS TILE OPENS SPECIAL REQUESTS ONLY (Muhanad, 2026-10-21: "i cant see why bodcast is
         show when this is clicked there is already a card for bodcast so this has no need to be there"). On the
         manager's page the sheet counts and lists special requests, the companies that asked and how many of his
         sales agents sent one; broadcasts are on the Broadcasts card and The week. The sales agent's own page is
         unchanged: there this sheet is the only place his broadcasts of the dates are counted. */
      if (k === 'offers' && !MY) {
        list = list.filter(function (e) { return e.c !== null; });
        var asking = A.crew.filter(function (p) { return p.n.special > 0; }).length;
        body = kv([[n.special, t('Special requests')], [distinct(list, 'c').length, t('Companies asked')], [t('{a} of {b}', { a: asking, b: OWN }), t('Sales agents')]]) +
          (list.length ? '<p class="sec">' + t('Newest first') + '</p>' + feed(list.slice(0, 12), true) + (list.length > 12 ? more(list.length - 12) : '') : '<p class="note">' + t('None recorded in these dates.') + '</p>');
      } else if (k === 'offers') {
        body = kv([[n.special, t('Special requests')], [n.broadcast, t('Broadcasts')], [distinct(list, 'c').length, t('Companies asked')]]) +
          '<p class="note">' + (MY ? t('These are counted by themselves when you send an offer. There is nothing to type. A broadcast is counted once, however many times you send it.') : t('{x} sales agents sent an offer.', { x: t('{a} of {b}', { a: A.sending, b: OWN }) })) + '</p>' + (list.length ? '<p class="sec">' + t('Newest first') + '</p>' + feed(list.slice(0, 12), !MY) + (list.length > 12 ? (MY ? '<p class="note">' + t('{n} more in these dates.', { n: list.length - 12 }) + '</p>' : more(list.length - 12)) : '') : '');
      } else if (k === 'asked') {
        body = list.length ? '<div class="rows">' + list.map(function (c) {
          var who = distinct(A.list.filter(function (e) { return e.c === c.id && e.k === 'offer'; }), 'm').map(function (m) { return esc(TEAM[m].name); }).concat(A.waitPer.some(function (e) { return e.c === c.id; }) ? [ADM || !A.waitPer.some(function (e) { return e.c === c.id && e.m === B.me; }) ? t('to hand over') : t('Sent by you · to hand over')] : []).join(AR ? '، ' : ', ');
          return '<button class="row" type="button" data-c="' + c.id + '"><span class="nm">' + esc(c.name) + '</span><span class="val">' + A.byC[c.id].special + '<small>' + t('Requests') + '</small></span><span class="sub">' + who + '</span></button>';
        }).join('') + '</div>' : '<p class="note">' + t('No company asked in these dates.') + '</p>';
      } else if (k === 'orientation' || k === 'workshop') {
        var okN = list.filter(function (x) { return x.f.ok; }).length;
        body = kv([[okN, k === 'orientation' ? t('Led to a request') : t('Led to a meeting')], [list.length - okN, t('Nothing followed yet')], [distinct(list.map(function (x) { return x.e; }), 'c').length, t('Companies')]]) +
          /* on his own page the row does not repeat his name: only who went with him */
          (list.length ? '<p class="sec">' + t('Newest first') + '</p><div class="rows">' + list.map(MY ? function (x) { return entryRow(x.e); } : visitRow).join('') + '</div>' : none);
      } else if (k === 'meeting') {
        body = list.length ? (MY ? '<div class="rows">' + list.map(entryRow).join('') + '</div>' : feed(list.slice(0, 14), true) + (list.length > 14 ? more(list.length - 14) : '')) : none;
      } else {
        body = (k !== 'reservation' && n.value ? '<p class="note">' + t('{v} contracted', { v: money(n.value) }) + '</p>' : '') + (list.length ? '<div class="rows">' + list.map(dealRow).join('') + '</div>' : none);
      }
      /* a salesperson's page has no downloads at launch: reports are the manager's (held as an upgrade) */
      showSheet('<div><h3>' + (k === 'offers' && !MY ? t('Special requests') : TILE[k]) + '</h3><p class="role">' + rangeText() + ' · ' + list.length + '</p></div>' + body + (MY ? '' : dlBtn('tile:' + k, t('Download this list'))));
    }

    /* ---- recording for the team: an orientation, a workshop, a meeting, a reservation, a contract, a cancellation ----
       For anyone under him, and for himself: he sells too. On the demo book it is kept on this phone. On
       the store (build 135) the database saves it, and checks that he leads the person he chose.
       WHAT KEEPS IT ACCURATE is what keeps a sales agent's own entry accurate (above): the company is
       picked, never typed; a unit code is looked up as it is typed, and a code no unit has is refused; a
       contract is made from one of the team's open reservations, so the unit, the price and the names
       are not typed twice; the same visit twice, and a second reservation on one unit, are refused. */
    var recKind = 'orientation', recFor = -1;
    /* who an entry can be for: the sales agents he leads, then himself */
    /* build 140 (Muhanad, 2026-10-10): "the sales manger is not allowed to close deal by himself there should
       be a sales agent in the deal", and a visit "must carru a sales agent as the orientation and workshops
       are not what a manager should do alone". So the one an entry belongs to is one of his sales agents:
       his own name is no longer in this list (the store refuses it too, mm_record). On a visit he can
       still be the second name, "Also went". */
    function recWho() { var l = [], i; for (i = 0; i < OWN; i++) l.push(i); return l; }
    function twice(k, m, c, d) {
      var o = { name: TEAM[m] ? TEAM[m].name : '', company: B.companies[c], date: fmt(d) };
      return k === 'workshop' ? t('A workshop is already recorded for {name} at {company} on {date}.', o) : t('An orientation is already recorded for {name} at {company} on {date}.', o);
    }
    function openRecord() {
      var k = recKind, went = k === 'orientation' || k === 'workshop', who = recWho(), i;
      var o = function (v, label) { return '<option value="' + esc(v) + '">' + esc(label) + '</option>'; };
      var date = '<label class="fld">' + (k === 'cancel' ? t('Cancelled on') : t('Date')) + '<input type="date" id="rD" min="' + iso(W12) + '" max="' + iso(0) + '" value="' + iso(0) + '"></label>';
      var err = '<p class="note bad" id="rErr" hidden></p>', body;
      if (k === 'cancel') {
        body = A.open.length ? '<label class="fld">' + t('Which reservation') + '<select id="rR">' + choose() + A.open.map(function (e) { return o(e.id, prod(e.p) + ' ' + e.u + ' · ' + book[e.c].name + ' · ' + TEAM[e.m].name + ' · ' + fmt(e.d)); }).join('') + '</select></label>' +
          '<div class="range">' + date + '<label class="fld">' + t('Reason') + '<select id="rW">' + choose() + B.why.map(function (w, n) { return o(n, WHYL[w]); }).join('') + '</select></label></div>' + err +
          '<button class="btn" type="button" id="rSave">' + t('Save cancellation') + '</button>'
          : '<p class="note">' + t('Your team has no open reservation to cancel.') + '</p>';
      } else {
        var names = who.map(function (m) { return o(m, TEAM[m].name); }).join(''), others = '';
        /* on the store a deal can be shared with a sales agent of another team: it then shows to both managers */
        if (B.mine !== undefined && B.mates !== undefined) for (i = OWN; i < B.mates; i++) if (i >= B.mine || gone243(i)) others += o(i, TEAM[i].name);
        var person = '<label class="fld">' + (went ? t('Who went') : t('Sales agent')) + '<select id="rM">' + choose() + names + '</select></label>';
        /* a company that is switched off, or still waiting for the admin, takes no new entry */
        var company = companyField(-1, []);
        var second = function (label, withMe) {
          var mine = names + (withMe && B.me !== undefined && TEAM[B.me] ? o(B.me, t('{name} (you)', { name: TEAM[B.me].name })) : '');
          return '<label class="fld">' + label + '<select id="rS"><option value="">' + t('No one') + '</option>' + (others ? '<optgroup label="' + esc(t('Your team')) + '">' + mine + '</optgroup><optgroup label="' + esc(t('Other teams')) + '">' + others + '</optgroup>' : mine) + '</select></label>';
        };
        var unit = '<label class="fld">' + t('Unit code') + '<input id="rU" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><p class="chk wait" id="rChk">' + t('Type the unit code to see the unit.') + '</p>';
        var price = function (label) { return '<label class="fld">' + label + '<input id="rV" type="text" inputmode="numeric" autocomplete="off"></label>'; };
        if (went) body = person + company + '<div class="range">' + date + second(t('Also went'), true) + '</div>';
        else if (k === 'meeting') body = person + company + meetProject() + '<div class="range">' + meetType() + date + '</div>' + whereField('rW2');
        else if (k === 'reservation') body = person + company + unit + meetBox() + '<div class="range">' + price(t('Reservation price, EGP')) + date + '</div>' + second(t('Split the deal with'));
        else body = '<label class="fld">' + t('Which reservation was signed') + '<select id="rR">' + (A.open.length ? choose() : '') + A.open.map(function (e) { return o(e.id, e.u + ' · ' + book[e.c].name + ' · ' + TEAM[e.m].name + ' · ' + fmt(e.d)); }).join('') + '<option value="">' + t('A unit with no reservation recorded') + '</option></select></label>' +
          '<div class="form" id="rFree"' + (A.open.length ? ' hidden' : '') + '>' + person + company + unit + second(t('Split the deal with')) + '</div>' + meetBox() + MM.contractPlan.field(undefined, '') + '<div class="range">' + price(t('Contract price, EGP')) + date + '</div>';
        body += err + '<button class="btn" type="button" id="rSave">' + SAVE[k] + '</button>';
      }
      showSheet('<div><h3>' + t('Record for your team') + '</h3><p class="role">' + t('For any sales agent under you') + '</p></div><div class="form">' +
        '<div class="chips">' + [['orientation', t('Orientation')], ['workshop', t('Workshop')], ['meeting', t('Meeting')], ['reservation', t('Reservation')], ['contract', t('Contract')], ['cancel', t('Cancellation')]].map(function (x) { return '<button class="chip" type="button" data-k="' + x[0] + '" aria-pressed="' + (k === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + body + '</div>');
      if (k === 'contract') fromReservation(); else meetAsk();
    }
    function saveRecord() {
      var k = recKind, went = k === 'orientation' || k === 'workshop', bad = function (msg) { var n = $('rErr'); n.textContent = msg; n.hidden = false; };
      var date = B.fromIso($('rD').value), rs = null, r = null, u, v, d, code = '', out, need;
      if (!date || recAgo($('rD').value) !== B.agoOf(date)) return bad(t('Choose a date in the last 12 weeks.'));
      d = B.agoOf(date);
      if (k === 'cancel' && unpicked('rR')) return bad(t('Choose the reservation.'));
      if (k === 'contract' && unpicked('rR')) return bad(t('Choose which reservation was signed.'));
      if (k === 'cancel' || (k === 'contract' && $('rR').value)) {
        rs = A.open.filter(function (x) { return x.id === $('rR').value; })[0];
        if (!rs) return bad(t('That reservation is no longer open.'));
        /* neither can be dated before the reservation it follows */
        if (d > rs.d) return bad(k === 'cancel' ? t('A cancellation cannot be dated before its reservation ({date}).', { date: fmt(rs.d) }) : t('A contract cannot be dated before its reservation ({date}).', { date: fmt(rs.d) }));
        code = rs.u;
      }
      if (k === 'cancel' && unpicked('rW')) return bad(t('Choose the reason.'));
      if (k === 'cancel') out = B.cancel(rs.id, date, B.why[+$('rW').value]);
      else {
        r = { k: k, date: date };
        /* the contract keeps the reservation's company, unit and names: a split deal stays split */
        if (rs) { r.c = rs.c; r.u = rs.u; r.p = rs.p; r.of = rs.id; r.m = rs.m; if (rs.m2 !== undefined) r.m2 = rs.m2; }
        else {
          if (unpicked('rM')) return bad(t('Choose the sales agent.'));
          pickExact(); if ($('rC').value === '') return bad(t('Choose the brokerage company.'));
          r.c = +$('rC').value; r.m = +$('rM').value;
        }
        if (k === 'meeting') { if (manyProjects()) { if (!$('rJ').value) return bad(t('Choose the project.')); r.pj = $('rJ').value; } if (unpicked('rP')) return bad(t('Choose the unit type.')); r.p = $('rP').value; }
        if (k === 'reservation' || (k === 'contract' && !rs)) {
          code = $('rU').value.trim().toUpperCase(); u = B.unit(code);
          if (!code) return bad(t('Enter the unit code.'));
          if (!u) return bad(t('No unit has this code. Check it and type it again.'));
          /* one unit, one open reservation, one contract: judged here on the team's rows, and by the store on everyone's */
          if (all.some(function (x) { return x.k === 'contract' && String(x.u).toUpperCase() === code; })) return bad(t('A contract is already recorded on {code}.', { code: code }));
          if (all.some(function (x) { return x.k === 'reservation' && !x.end && String(x.u).toUpperCase() === code; })) return bad(t('There is already an open reservation on {code}.', { code: code }));
          r.u = u.code; r.p = B.productOf(u);
        }
        if (k === 'reservation' || k === 'contract') {
          /* the price as typed, in pounds: digits only, in either script (js/inventory.js reads both) */
          v = MM.inventory.num($('rV').value);
          if (!(v > 0)) return bad(t('Enter the price in EGP.'));
          r.v = v;
        }
        /* build 141: no contract without the plan it was signed on */
        need = k === 'contract' ? planOnto(r) : ''; if (need) return bad(need);
        if (!rs && $('rS') && $('rS').value !== '' && +$('rS').value !== r.m) r.m2 = +$('rS').value;
        /* build 145: the meeting behind it, asked when none is recorded; a meeting says where it was */
        need = meetOnto(r); if (need) return bad(need);
        if (k === 'meeting') r.on = online('rW2');
        if (went && events.some(function (x) { return x.k === k && x.c === r.c && x.d === d && x.m === r.m; })) return bad(twice(k, r.m, r.c, d));
        recFor = r.m;
        out = B.add(r);
      }
      var c = rs ? rs.c : r.c;
      var saved = function (e) {
        if (!e) return bad(k === 'cancel' ? t('That reservation is no longer open.') : t('This could not be saved. Try again.'));
        load(); refresh(); compute(); closeSheet(); draw(true);
        toast(t(B.demo ? 'Saved in this demo: {what}' : 'Saved: {what}', { what: KIND[e.k] + ' · ' + book[e.c].name + (TEAM[e.m] ? ' · ' + TEAM[e.m].name : '') }));
      };
      /* the store answers later, and may refuse: the button waits, and a refusal is said in words */
      if (out && typeof out.then === 'function') {
        var btn = $('rSave'); btn.disabled = true; btn.classList.add('busy');
        out.then(saved, function (x) { if ($('rSave')) { $('rSave').disabled = false; $('rSave').classList.remove('busy'); bad(refused(x, code, c, d)); } });
        return;
      }
      saved(out);
    }

    /* ---- downloads (build 118) --------------------------------------------------
       Muhanad: "whatever is downloaded as an analysis, we need it to be a very detailed PDF with
       infographics, with charts", its tables as clean as the payment plan sheet, in Main Marks'
       branding, carrying the name of the manager who downloaded it.

       ONE DESCRIPTION, TWO FILES. A report is a cover (what it is, ONE sentence saying what it found,
       tiles, one picture) and SECTIONS; each section is a reading in plain sentences, a chart and a
       table. js/report.js draws it as a PDF; js/xlsx.js writes the same tables as sheets. Neither works
       a figure out, so the two cannot disagree.

       SECTIONS ARE WRITTEN ONCE and shared: a card's download holds only its own sections, "Whole team"
       holds them all, in the page's order.

       THE SENTENCES DESCRIBE, THEY NEVER PRESCRIBE. "Six companies went quiet" is the report's to say;
       what to do about them is the manager's. */
    var PAL = { green: '#1E9E78', yellow: '#E0A800', slate: '#7C8794', light: '#CFC8C0', orange: '#A8D957', black: '#070B15', red: '#C4472F' };
    var SCOL = { active: PAL.green, quiet: PAL.yellow, inactive: PAL.slate, never: PAL.light };
    var CAP = 40;                                   /* rows of a long table the PDF prints; the Excel file has them all */
    function when2(e) { var d = B.dateOf(e.d); d.setHours(Math.floor(e.t / 60), e.t % 60, 0, 0); return d; }
    function outcome(e) {
      var o = isVisit(e) ? followed(e).text : e.k === 'cancel' ? WHYL[e.why] : e.k !== 'reservation' ? '' : e.end === 'cancel' ? t('later cancelled, {date}', { date: fmt(e.endD) }) : e.end === 'contract' ? t('became a contract') : t('still open');
      /* build 145: no meeting behind it, and why; a meeting held online */
      var m = e.nm ? t('No meeting') + ' · ' + NOMEET[e.nm] + (e.note ? ': ' + e.note : '') : e.k === 'meeting' && e.on ? t('Online') : '';
      return [o, m].filter(Boolean).join(' · ');
    }
    function sum(list, get) { return list.reduce(function (a, x) { return a + (get(x) || 0); }, 0); }
    function capped(tb) {
      if (tb.rows.length > CAP) { tb.pdfRows = tb.rows.slice(0, CAP); tb.more = t('{n} more rows are in the Excel file.', { n: tb.rows.length - CAP }); }
      return tb;
    }
    function eventTable(name, list, deals) {
      var rows = list.slice().sort(newest);
      var cols = [{ h: t('When'), w: 22, type: 'datetime' }, { h: t('What'), w: 20 }, { h: t('Brokerage company'), w: 23 }, { h: t('Sales agent'), w: 22 }, { h: t('Split with'), w: 14 }, { h: t('Unit type'), w: 15 }, { h: t('Unit code'), w: 11 }, { h: t('Area, m²'), w: 8, type: 'int' }, { h: t('Price, EGP'), w: 19, type: 'money' }]
        .concat(deals ? [] : [{ h: t('Sent as'), w: 17 }]).concat([{ h: t('Outcome or reason'), w: 22 }]);
      var tb = { title: name, cols: cols, rows: rows.map(function (e) {
        var r = [when2(e), KIND[kindOf(e)], e.c === null ? '' : book[e.c].name, TEAM[e.m].name, e.m2 !== undefined ? TEAM[e.m2].name : '', e.p ? prod(e.p) : '', e.u || '', e.area || '', e.v || ''];
        if (!deals) r.push(e.ch ? CH[e.ch] : '');
        r.push(outcome(e));
        return r;
      }) };
      var signed = rows.filter(function (e) { return e.k === 'contract'; });
      if (deals && signed.length) {
        tb.total = ['', t('Contracts signed'), signed.length, '', '', '', '', '', sum(signed, function (e) { return e.v; }), ''];
      }
      return capped(tb);
    }
    /* who in the team; when nobody dealt with it in the dates, whoever handled it BEFORE, and it says so */
    function whoOn(c) {
      var now = distinct(A.list.filter(function (e) { return e.c === c.id; }), 'm').map(function (m) { return TEAM[m].name; }).join(', ');
      return now || (c.who12.length ? c.who12.slice(0, 2).map(function (x) { return TEAM[x.m].name; }).join(', ') + ' ' + t('(before)') : '');
    }
    /* the lists a manager ACTS on (gone quiet, inactive, never asked) have no figures in the dates by
       definition: their table says what he needs for the call instead of seven columns of zero */
    function leanTable(name, list) {
      return capped({ title: name, cols: [{ h: '#', w: 5, type: 'int' }, { h: t('Brokerage company'), w: 26 }, { h: t('State today'), w: 13 }, { h: t('Last request'), w: 14, type: 'date' }, { h: t('Days silent'), w: 10, type: 'int' }, { h: t('Requests in all'), w: 11, type: 'int' }, { h: t('Furthest step'), w: 18 }, { h: t('Last orientation or workshop'), w: 24 }, { h: t('Who in your team'), w: 32 }],
        rows: list.map(function (c, i) { var v = c.ev.filter(isVisit).sort(function (a, b) { return a.d - b.d; })[0]; return [i + 1, c.name, STATE[c.state], c.days === null ? '' : B.dateOf(c.days), c.days === null ? '' : c.days, c.total, STEP[c.step][1], v ? KIND[v.k] + ' · ' + fmt(v.d) : c.past && c.past.visit !== null ? fmt(c.past.visit) : t('None recorded'), whoOn(c)]; }),
        total: list.length ? ['', count(list.length, 'company'), '', '', '', sum(list, function (c) { return c.total; }), '', '', ''] : null });
    }
    function companyTable(name, list) {
      var n = function (c) { return A.byC[c.id]; };
      return capped({ title: name, cols: [{ h: '#', w: 5, type: 'int' }, { h: t('Brokerage company'), w: 24 }, { h: t('State today'), w: 12 }, { h: t('Last request'), w: 12, type: 'date' }, { h: t('Special requests'), w: 10, type: 'int' }, { h: t('Requests in all'), w: 10, type: 'int' }, { h: t('Meetings'), w: 10, type: 'int' }, { h: t('Reservations'), w: 11, type: 'int' }, { h: t('Cancelled reservations'), w: 11, type: 'int' }, { h: t('Contracts'), w: 10, type: 'int' }, { h: t('Sales, EGP'), w: 16, type: 'money' }, { h: t('Who in your team'), w: 28 }],
        rows: list.map(function (c, i) { return [i + 1, c.name, STATE[c.state], c.days === null ? '' : B.dateOf(c.days), n(c).special, c.total, n(c).meeting, n(c).reservation, n(c).cancel, n(c).contract, n(c).value, whoOn(c)]; }),
        total: list.length ? ['', count(list.length, 'company'), '', '', sum(list, function (c) { return n(c).special; }), sum(list, function (c) { return c.total; }), sum(list, function (c) { return n(c).meeting; }), sum(list, function (c) { return n(c).reservation; }), sum(list, function (c) { return n(c).cancel; }), sum(list, function (c) { return n(c).contract; }), sum(list, function (c) { return n(c).value; }), ''] : null });
    }
    /* SALES AGENT PERFORMANCE (Muhanad, 2026-10-30: a better name than "Who did what", and it should show the
       orientations, the workshops and the new companies each sales agent added or opened).
       OPENED: the first request a company sent this team is the new company of the sales agent on that row. A
       name he added goes out with his offer, so "added" is that same row and counts once. These are the
       companies of the New chip (A.fresh), less any whose only request is a manager's waiting offer, which is
       in no team figure until it is handed over (build 140). */
    function opened() {
      var by = {};
      A.fresh.forEach(function (c) { var r = c.reqs.filter(function (e) { return !e.wait; })[0]; if (r && r.d >= period.to) (by[r.m] || (by[r.m] = [])).push(c); });
      return by;
    }
    /* one table for the Excel file; on the upright page it is two, or sixteen columns would not fit */
    function peopleTables() {
      var n = A.tot, by = opened(), fresh = function (p) { return (by[p.id] || []).length; };
      var all = { excelOnly: true, title: t('Sales agents'), cols: [{ h: '#', w: 5, type: 'int' }, { h: t('Sales agent'), w: 22 }, { h: t('Title'), w: 28 }, { h: t('Code'), w: 12 }, { h: t('Offers sent'), w: 10, type: 'int' }, { h: t('Special requests'), w: 10, type: 'int' }, { h: t('Broadcasts'), w: 12, type: 'int' }, { h: t('Companies'), w: 12, type: 'int' }, { h: t('New companies'), w: 12, type: 'int' }, { h: t('Orientations'), w: 13, type: 'int' }, { h: t('Workshops'), w: 12, type: 'int' }, { h: t('Meetings'), w: 12, type: 'int' }, { h: t('Reservations'), w: 14, type: 'int' }, { h: t('Cancelled reservations'), w: 14, type: 'int' }, { h: t('Contracts'), w: 12, type: 'int' }, { h: t('Sales, EGP'), w: 18, type: 'money' }],
        rows: A.folk.map(function (p, i) { return [i + 1, p.name, title(p.title), p.code, p.n.offers, p.n.special, p.n.broadcast, p.companies, fresh(p), p.n.orientation, p.n.workshop, p.n.meeting, p.n.reservation, p.n.cancel, p.n.contract, p.n.value]; }),
        total: ['', t('The team together'), '', '', n.offers, n.special, n.broadcast, A.asked.length, sum(A.folk, fresh), n.orientation, n.workshop, n.meeting, n.reservation, n.cancel, n.contract, n.value] };
      var part = function (name, at) { var cut = function (r) { return at.map(function (j) { return r[j]; }); }; return { pdfOnly: true, title: name, cols: cut(all.cols), rows: all.rows.map(cut), total: cut(all.total) }; };
      return [part(t('Activity, by sales agent'), [0, 1, 4, 5, 6, 7, 8, 9, 10]), part(t('Results, by sales agent'), [0, 1, 2, 3, 11, 12, 13, 14, 15]), all];
    }
    function tilesOf(n, first) {
      return (first || []).concat([[t('Special requests'), n.special], [t('Meetings'), n.meeting], [t('Reservations'), n.reservation], [t('Contracts'), n.contract], [t('Sales, EGP'), n.value, 'money'], [t('Broadcasts'), n.broadcast], [t('Cancelled reservations'), n.cancel]]);
    }
    function stateDonut() { return { type: 'donut', title: t('Companies by state, today'), centre: t('companies'), rows: ORDER.map(function (k) { return [STATE[k], count4[k], SCOL[k]]; }) }; }

    /* ---- the sections ---- */
    function secHealth() {
      var d = A.delta, sign = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); };
      var notes = [t('{a} active, {b} gone quiet, {c} inactive and {d} never asked.', { a: count4.active, b: count4.quiet, c: count4.inactive, d: count4.never })];
      if (d) notes.push(t('Since {date}: active {a}, gone quiet {b}, inactive {c}, never asked {d}.', { date: fmt(period.from + 1), a: sign(d.active), b: sign(d.quiet), c: sign(d.inactive), d: sign(d.never) }));
      notes.push(t('Your team worked with {a} of {b} companies in these dates, and {c} of them brought a meeting.', { a: A.reached, b: book.length, c: A.effective }));
      return { where: [TABN.home, t('Brokerage health')], kicker: t('Brokerage health'), title: t('Where the {n} companies stand today', { n: book.length }),
        text: [t('A company is active when it asked your team for an offer in the last two weeks, gone quiet after two weeks of silence, and inactive after a month.')], notes: notes,
        charts: [stateDonut()],
        tables: [{ title: t('Brokerage health'), cols: [{ h: t('State today'), w: 30 }, { h: t('Companies'), w: 14, type: 'int' }, { h: t('Change in these dates'), w: 20 }],
          rows: ORDER.map(function (k) { return [STATE[k], count4[k], d ? sign(d[k]) : '']; }), total: [t('All companies'), book.length, ''] }] };
    }
    function secTrend(weeks, heading, what, notes) {
      var best = weeks.reduce(function (a, w) { return w.n > a.n ? w : a; }, weeks[0]);
      notes = (notes || []).slice();
      if (best.n) notes.push(t('The busiest week started {date}, with {n}.', { date: fmt(best.from), n: best.n }));
      notes.push(t('{n} in the 12 weeks together.', { n: sum(weeks, function (w) { return w.n; }) }));
      return { kicker: t('Over time'), title: heading,
        text: [t('Each column is one week, the oldest on the left. The weeks inside the dates of this report are in orange.')], notes: notes,
        charts: [{ type: 'columns', title: what, rows: weeks.map(function (w) { return [fmt(w.from), w.n, (w.to <= period.from && w.from >= period.to) ? PAL.orange : PAL.black]; }) }],
        tables: [{ excelOnly: true, title: what, cols: [{ h: t('Week'), w: 30 }, { h: what, w: 16, type: 'int' }, { h: t('In these dates'), w: 14 }], rows: weeks.map(function (w) { return [fmt(w.from) + ' – ' + fmt(w.to), w.n, (w.to <= period.from && w.from >= period.to) ? t('Yes') : '']; }) }] };
    }
    function secRank(f, heading, text, list, notes) {
      var m = metric(f), top = list.slice(0, 10), lean = f === 'quiet' || f === 'inactive' || f === 'never';
      return { where: chipName(f) ? [TABN.companies, chipName(f)] : undefined, kicker: t('Ranking'), title: heading, text: [text], notes: notes || [],
        charts: top.length && top.some(function (c) { return m.get(c) > 0; }) ? [{ type: 'hbar', keepZero: true, title: t('The first {n}, by {what}', { n: top.length, what: m.lab }), rows: top.map(function (c) { return [c.name, m.get(c), STATE[c.state] + ' · ' + ago(c), c.state === 'never' ? PAL.slate : SCOL[c.state]]; }) }] : [],
        tables: [lean ? leanTable(heading, list) : companyTable(heading, list)] };
    }
    /* MOVEMENT, as a page: the ladder as a picture, how many moved each way, and every company that moved */
    var TOUCH = { asked: ['orientation'], back: ['orientation', 'workshop'], met: ['workshop', 'orientation'], res: ['workshop'], nomeet: ['workshop'], oriented: ['orientation'] };
    function touchText(key, r) {
      var d = key === 'nomeet' || key === 'oriented' ? 0 : key === 'res' ? (r.meet ? r.meet.d : null) : r.e ? r.e.d : null, v;
      if (!TOUCH[key] || d === null) return '';
      v = touchOf(r.c, TOUCH[key], d);
      return v ? KIND[v.k] + ' ' + fmt(v.d) + ' · ' + TEAM[v.m].name + ': ' + followed(v).text : t('None recorded');
    }
    function secMovement() {
      var M = A.move, n = [0, 0, 0, 0, 0], rows = [], groups = M.up.concat(M.still, M.down);
      book.forEach(function (c) { n[c.step]++; });
      groups.forEach(function (g) { g.rows.forEach(function (r) { rows.push([g.label, r.c.name, r.c.step > r.c.l0 ? STEP[r.c.l0][0] + ' → ' + STEP[r.c.step][0] : r.c.was !== r.c.state ? STATE[r.c.was] + ' → ' + STATE[r.c.state] : STATE[r.c.state], r.e ? B.dateOf(r.e.d) : (r.c.days === null ? '' : B.dateOf(r.c.days)), r.e && r.e.m !== undefined ? TEAM[r.e.m].name : whoOn(r.c), touchText(g.key, r)]); }); });
      var gcol = function (g) { return M.up.indexOf(g) !== -1 ? PAL.green : M.down.indexOf(g) !== -1 ? (g.key === 'quiet' ? PAL.yellow : PAL.slate) : PAL.light; };
      return { where: [TABN.home, t('Movement')], kicker: t('Movement'), title: t('Who moved up, who moved down'),
        text: [t('The ladder is how far each company has ever got with your team: asked, brought a meeting, reserved, signed. A company stands on the highest step it has reached. This page compares the day before these dates with today, and counts each company once.')],
        notes: [t('{a} moved up, {b} moved down, {c} not moving.', { a: count(moveCount(M.up), 'company'), b: moveCount(M.down), c: moveCount(M.still) }),
          t('On the ladder today: {a} never asked, {b} asked and brought no meeting, {c} brought a meeting, {d} reserved, {e} signed.', { a: n[0], b: n[1], c: n[2], d: n[3], e: n[4] }),
          t('{a} companies climbed a step in these dates.', { a: M.plus.reduce(function (x, y) { return x + y; }, 0) })],
        charts: [{ type: 'hbar', keepZero: true, title: t('The ladder today, and who climbed onto each step in these dates'), rows: STEP.map(function (st, i) { return [st[1], n[i], M.plus[i] ? '+' + M.plus[i] + ' ' + t('in these dates') : '', i ? PAL.black : PAL.light]; }) },
          { type: 'hbar', title: t('What happened, by number of companies'), rows: groups.filter(function (g) { return g.rows.length; }).map(function (g) { return [g.label, g.rows.length, '', gcol(g)]; }) }],
        tables: [({ title: t('Every company that moved, or is not moving'), cols: [{ h: t('What happened'), w: 22 }, { h: t('Brokerage company'), w: 22 }, { h: t('From, to'), w: 22 }, { h: t('When'), w: 13, type: 'date' }, { h: t('Who in your team'), w: 24 }, { h: t('What the team did before'), w: 40 }], rows: rows })] };
    }
    /* ORIENTATIONS AND WORKSHOPS, as a page: each visit beside what followed it */
    function secVisits(list, heading) {
      var per = {}, ok = list.filter(function (x) { return x.f.ok; }).length;
      list.forEach(function (x) { var p = per[x.e.m] || (per[x.e.m] = [0, 0]); p[x.f.ok ? 0 : 1]++; });
      var o = list.filter(function (x) { return x.e.k === 'orientation'; }), w = list.filter(function (x) { return x.e.k === 'workshop'; });
      return { where: [TABN.home, t('Orientations') + ' · ' + t('Workshops')], kicker: t('What the team did'), title: heading,
        text: [t('An orientation is a visit to a company to present the project. A workshop is a working session at a company that asks a lot and has brought no meeting. Each one is shown beside what followed it: a request within 7 business days of an orientation, a meeting within 14 business days of a workshop. Friday is not counted.')],
        notes: [t('{a} and {b} in these dates.', { a: count(o.length, 'orientation'), b: count(w.length, 'workshop') }), t('{a} of {b} were followed by a request or a meeting.', { a: ok, b: list.length })],
        charts: list.length ? [{ type: 'stacked', title: t('Visits, by who went'), series: [{ name: t('Followed by a request or a meeting'), color: PAL.green }, { name: t('Nothing followed yet'), color: PAL.light, ink: '#141210' }], rows: Object.keys(per).sort(function (a, b) { return per[b][0] + per[b][1] - per[a][0] - per[a][1]; }).map(function (m) { return [TEAM[m].name, per[m]]; }) }] : [],
        tables: [capped({ title: heading, cols: [{ h: t('When'), w: 14, type: 'date' }, { h: t('What'), w: 16 }, { h: t('Brokerage company'), w: 26 }, { h: t('Who went'), w: 22 }, { h: t('Also went'), w: 20 }, { h: t('What followed'), w: 34 }],
          rows: list.map(function (x) { var e = x.e; return [B.dateOf(e.d), KIND[e.k], book[e.c].name, TEAM[e.m].name, e.m2 !== undefined ? TEAM[e.m2].name : '', x.f.text]; }) })] };
    }
    function funnelChart(own) {
      var n = own || A.tot;
      return { type: 'hbar', keepZero: true, title: t('From request to contract'), rows: [[t('Special requests'), n.special, '', PAL.black], [t('Meetings'), n.meeting, '', PAL.slate], [t('Reservations'), n.reservation, '', PAL.yellow], [t('Contracts'), n.contract, '', PAL.green]] };
    }
    function secFunnel() {
      var n = A.tot, res = A.list.filter(function (e) { return e.k === 'reservation'; }), notes = [];
      var became = res.filter(function (e) { return e.end === 'contract'; }).length, gone = res.filter(function (e) { return e.end === 'cancel'; }).length;
      if (n.meeting && n.special >= 5) notes.push(t('One meeting for every {n} special requests.', { n: Math.max(1, Math.round(n.special / n.meeting)) }));
      if (res.length) notes.push(t('Of {n} reservations made in these dates, {a} became a contract, {b} were cancelled and {c} are still open.', { n: res.length, a: became, b: gone, c: res.length - became - gone }));
      if (n.contract) notes.push(t('{x} signed in these dates, worth {v}.', { x: count(n.contract, 'contract'), v: money(n.value) }));
      if (n.cancel) notes.push(t('{x} recorded in these dates.', { x: count(n.cancel, 'cancellation') }));
      return { kicker: t('Results'), title: t('From request to contract'),
        text: [t('A special request is a company asking for an offer: a sign it has a client. This is how far those requests travelled in these dates.')], notes: notes,
        charts: [funnelChart()],
        tables: [{ title: t('From request to contract'), cols: [{ h: t('Step'), w: 30 }, { h: t('Count'), w: 14, type: 'int' }],
          rows: [[t('Special requests'), n.special], [t('Broadcasts'), n.broadcast], [t('Companies that asked'), A.asked.length], [t('Meetings'), n.meeting], [t('Reservations'), n.reservation], [t('Cancelled reservations'), n.cancel], [t('Contracts'), n.contract]], total: [t('Sales, EGP'), n.value] }] };
    }
    function secTeam() {
      var idle = A.crew.filter(function (p) { return !p.n.offers; }).map(function (p) { return p.name; });
      var notes = [t('{x} sales agents sent an offer.', { x: t('{a} of {b}', { a: A.sending, b: OWN }) })];
      if (idle.length) notes.push(t('Nothing sent in these dates: {names}.', { names: idle.join(', ') }));
      notes.push(t('Special requests are counted apart from broadcasts: a broadcast goes to no company in particular.'));
      var n = A.tot, by = opened(), fresh = [], wait = 0;
      A.folk.forEach(function (p) { (by[p.id] || []).forEach(function (c) { fresh.push(c); if (B.waiting && B.waiting(c.id)) wait++; }); });
      notes.push(t('{a} and {b} in these dates.', { a: count(n.orientation, 'orientation'), b: count(n.workshop, 'workshop') }));
      notes.push(t('New companies in these dates: {n}.', { n: fresh.length }) + (wait ? ' ' + t('{n} of them waiting for approval.', { n: wait }) : ''));
      var charts = [{ type: 'stacked', title: t('Offers sent, by sales agent'), series: [{ name: t('Special requests'), color: PAL.black }, { name: t('Broadcasts'), color: PAL.light, ink: '#141210' }], rows: A.folk.map(function (p) { return [p.name, [p.n.special, p.n.broadcast]]; }) }];
      if (n.orientation || n.workshop) charts.push({ type: 'stacked', title: t('Orientations and workshops, by sales agent'), series: [{ name: t('Orientations'), color: PAL.black }, { name: t('Workshops'), color: PAL.light, ink: '#141210' }], rows: A.folk.map(function (p) { return [p.name, [p.n.orientation, p.n.workshop]]; }) });
      if (fresh.length) charts.push({ type: 'hbar', keepZero: true, title: t('New companies, by sales agent'), rows: A.folk.map(function (p) { return [p.name, (by[p.id] || []).length, '', PAL.black]; }) });
      return { where: [TABN.team, t('Your sales agents')], kicker: t('The team'), title: t('Sales agent performance'), text: [t('What each sales agent did in these dates, and what it brought.'), t('A new company is one that sent your team its first request in these dates. It counts once, for the sales agent who answered that request, whether the name was on the list or that agent added it. A visit made by two counts for each of them.')], notes: notes,
        charts: charts,
        tables: peopleTables() };
    }
    function secDeals(list, heading, chartless) {
      return { where: [TABN.team, t('Reservations, contracts, cancellations')], kicker: t('Results'), title: heading,
        text: [t('Every reservation, contract and cancellation recorded in these dates. A cancelled reservation stays in the list, with its reason.')], notes: [],
        charts: chartless || !A.salesByC.length ? [] : [{ type: 'hbar', title: t('Sales by company'), fmt: money, rows: A.salesByC.slice(0, 10).map(function (x) { return [x.c.name, x.v, count(x.n, 'contract'), PAL.green]; }) }],
        tables: [eventTable(heading, list, true)] };
    }
    function secCancel(list) {
      var by = {}; list.forEach(function (e) { by[e.why] = (by[e.why] || 0) + 1; });
      var cols = [PAL.red, PAL.yellow, PAL.slate, PAL.light];
      return { where: [TABN.team, t('Reservations, contracts, cancellations')], kicker: t('Results'), title: t('Cancelled reservations'),
        text: [t('A reservation that was withdrawn. It is kept in the history with its date and reason, and counted apart.')], notes: [],
        charts: [{ type: 'donut', title: t('Cancellations by reason'), centre: t('cancelled'), rows: B.why.filter(function (w) { return by[w]; }).map(function (w, i) { return [WHYL[w], by[w], cols[i % cols.length]]; }) }],
        tables: [eventTable(t('Cancelled reservations'), list, true)] };
    }
    function secLog(list, heading) {
      return { kicker: t('The record'), title: heading, text: [t('Every row, the newest first.')], notes: [], charts: [], tables: [eventTable(heading, list)] };
    }

    function makeReport(name, kind, answer, tiles, sections, coverChart) {
      var made = new Date(), year = B.dateOf(0).getFullYear();
      /* ELIWAH 13 Dec 2026: a sales agent's own report (direct clients, companies added) is in his name */
      var MGR = MY ? (TEAM[ME] || { name: '', title: '', code: '' }) : ROOTMGR;
      var rep = { title: name, kind: t('Team Pulse') + ' · ' + kind, range: rangeText(),
        subtitle: ADM ? [H.label(), count(OWN, 'salesperson'), rangeText()].join(' · ') : MY ? [MGR.name, rangeText()].join(' · ') : t('{name}’s team · {n} · {dates}', { name: MGR.name, n: count(OWN, 'salesperson'), dates: rangeText() }),
        by: t('Prepared by {name}, {title} · {date}', { name: MGR.name, title: ADM ? t('Admin') : title(MGR.title), date: fmt(0) + ' ' + year }),
        /* only the demo book is marked: on the store the figures are the team's own (js/report.js and js/xlsx.js draw the mark only when this is set) */
        demo: B.demo ? t('DEMO FIGURES. The activity in this file is invented for the demonstration.') : '', rtl: AR,
        /* 12 Dec 2026, his rule: the PDF's band and foot are always English (js/mm/report.js) */
        en: { title: MM.enOf(name), kind: 'Team Pulse · ' + MM.enOf(kind), range: rangeEn(), demoFoot: 'DEMO FIGURES',
          by: MM.tEn('Prepared by {name}, {title} · {date}', { name: MGR.name, title: ADM ? 'Admin' : (MGR.title || ''), date: fmtEn(0) + ' ' + year }),
          demo: B.demo ? 'DEMO FIGURES. The activity in this file is invented for the demonstration.' : '' },
        answer: answer, summary: tiles, tilesMax: ADM ? 10 : 6, coverChart: coverChart, sections: sections,
        meta: [[t('Dates'), rangeText()], [t('Made on'), made, 'datetime'], [t('Prepared by'), MGR.name + (MGR.code ? ' (' + MGR.code + ')' : '')], [t('What it covers'), ADM ? H.label() : MY ? t('Your own activity') : t('Your team’s activity only')]],
        labels: { summary: t('In these dates'), summarySheet: t('Summary'), analysis: t('What it shows'), demoFoot: t('DEMO FIGURES'), page: t('Page {n} of {m}'), continued: t('continued'), none: t('Nothing in these dates.'),
          /* build 145, look B */ where: t('Where it is in the app'), how: t('How it is counted'), sentence: t('In one sentence'), contents: t('In this report'), andMore: t('{n} more inside') },
        tables: [], notes: answer ? [answer] : [] };
      sections.forEach(function (s) { (s.notes || []).forEach(function (n) { rep.notes.push(n); }); (s.tables || []).forEach(function (tb) { if (!tb.pdfOnly) rep.tables.push(tb); }); });
      return rep;
    }
    var STATE_TEXT = { active: t('Asked your team for an offer in the last two weeks.'), quiet: t('Was asking, then nothing for two weeks. The early warning.'), inactive: t('No request to your team for a month.'), never: t('Has not asked your team for an offer yet.') };
    function listTiles(name, list, f) {
      var n = function (c) { return A.byC[c.id]; };
      if (f === 'never') return [[name, list.length], [t('Had an orientation'), list.filter(function (c) { return c.ev.some(isVisit); }).length]];
      if (f === 'quiet' || f === 'inactive') return [[name, list.length], [t('Requests in all'), sum(list, function (c) { return c.total; })], [t('Brought a meeting before'), list.filter(function (c) { return c.step >= 2; }).length], [t('Longest silence, days'), list.reduce(function (a, c) { return Math.max(a, c.days || 0); }, 0)]];
      return [[name, list.length], [t('Special requests'), sum(list, function (c) { return n(c).special; })], [t('Meetings'), sum(list, function (c) { return n(c).meeting; })], [t('Contracts'), sum(list, function (c) { return n(c).contract; })], [t('Sales, EGP'), sum(list, function (c) { return n(c).value; }), 'money']];
    }
    function inList(list) { return t('{a} of {b} companies are in this list today.', { a: list.length, b: book.length }); }
    /* BUILD 145, THE REPORTS IN LOOK B, EMBER (his choice of 2026-10-11; js/report.js). Each page names where its
       subject is in the app, as a path in words ("Team › Build Check"): the look he chose had a picture of the
       screen there, and a phone cannot photograph its own screen into a file. The names are the app's own:
       the tabs, the cards, the chips of the Companies list. */
    var TABN = { home: ADM ? t('Analysis') : t('Home'), companies: t('Companies'), team: ADM ? t('Analysis') : t('Team'), analysis: t('Analysis') };
    function chipName(f) { return f === 'all' ? t('All') : f === 'effective' ? t('Effective') : f === 'nomeet' ? t('No meeting yet') : f === 'fresh' ? t('New') : STATE[f] || ''; }
    function whereOf(key) {
      var at = key.indexOf(':'), kind = at === -1 ? key : key.slice(0, at), arg = at === -1 ? '' : key.slice(at + 1), p, c;
      if (kind === 'state') return [TABN.companies, chipName(arg)];
      if (kind === 'effective' || kind === 'nomeet' || kind === 'fresh') return [TABN.companies, chipName(kind)];
      if (kind === 'direct') return MY ? [t('My activity'), t('Direct clients')] : [TABN.team, t('Direct clients')];
      if (kind === 'added') return MY ? [t('My activity'), t('Companies you added')] : [TABN.companies, t('Added by your team')];
      if (kind === 'deals' || kind === 'cancels') return [TABN.team, t('Reservations, contracts, cancellations')];
      if (kind === 'team') return [TABN.analysis, t('Whole team')];
      if (kind === 'cmp') return [TABN.team, t('Compare sales agents')];
      if (kind === 'person') { p = A.people.filter(function (x) { return x.id === +arg; })[0]; return p ? [TABN.team, p.name] : [TABN.team]; }
      if (kind === 'company') { c = book[+arg]; return c ? [TABN.companies, c.name] : [TABN.companies]; }
      if (kind === 'before') return [t('Worked with your team before')].concat(arg !== '' && TEAM[+arg] ? [TEAM[+arg].name] : []);
      if (kind === 'movement') return [TABN.home, t('Movement')];
      if (kind === 'visits') return [TABN.home, t('Orientations') + ' · ' + t('Workshops')];
      if (kind === 'tile' && TILE[arg]) return [TABN.home, TILE[arg]];
      return [];
    }
    /* a sales agent's, a company's or a tile's report is about that one place: every page of it is there */
    function describe(key) {
      var r = describeOf(key);
      if (r && ADM) r.sections.forEach(function (s) { s.where = [t('Admin')].concat(s.where || []); });
      if (r) { r.where = (ADM ? [t('Admin')] : []).concat(whereOf(key)); if (/^(person|company|tile):/.test(key)) (r.sections || []).forEach(function (s) { s.where = r.where; }); }
      return r;
    }
    function describeOf(key) {
      var at = key.indexOf(':'), kind = at === -1 ? key : key.slice(0, at), arg = at === -1 ? '' : key.slice(at + 1);
      var n = A.tot, name, list, p, c, mine, w;
      if (kind === 'state' && STATE[arg]) {
        name = arg === 'active' ? t('Active companies') : STATE[arg]; list = companyMatches(arg);
        return makeReport(name, t('Companies'), inList(list), listTiles(name, list, arg), [secRank(arg, name, STATE_TEXT[arg], list)], stateDonut());
      }
      if (kind === 'direct') {
        name = t('Direct clients'); list = A.direct;
        return makeReport(name, t('Direct clients'), t('{n} in these dates.', { n: count(list.length, 'client') }),
          [[name, list.length], [t('Sent with a margin'), list.filter(function (e) { return e.mg; }).length]],
          [{ where: whereOf('direct'), kicker: t('List'), title: name, text: [t('Offers locked to a client of the sales agent, not to a brokerage company. Never counted as a broadcast or a special request.')], notes: [], charts: [],
             tables: [capped({ title: name, cols: [{ h: '#', w: 5, type: 'int' }, { h: t('Date'), w: 12, type: 'date' }, { h: t('Client'), w: 24 }, { h: t('CRM ID'), w: 12 }, { h: t('Sales agent'), w: 18 }, { h: t('Unit'), w: 18 }, { h: t('Area, m²'), w: 9, type: 'int' }, { h: t('Price, EGP'), w: 14, type: 'money' }, { h: t('Margin'), w: 8 }, { h: t('Sent as'), w: 10 }],
               rows: list.map(function (e, i) { return [i + 1, B.dateOf(e.d), e.cl.name, e.cl.crm || '', TEAM[e.m] ? TEAM[e.m].name : '', (prod(e.p) + ' ' + (e.u || '')).trim(), e.area || '', e.v || '', e.mg ? '+' + e.mg + '%' : '', e.ch ? CH[e.ch] : '']; }) })] }]);
      }
      if (kind === 'added') {
        name = MY ? t('Companies you added') : t('Added by your team'); list = A.added;
        return makeReport(name, t('Companies'), t('{n} sent to the admin in these dates.', { n: count(list.length, 'company') }),
          [[name, list.length], [t('Approved'), list.filter(function (x) { return x.state === 'approved'; }).length], [t('Waiting for the admin'), list.filter(function (x) { return x.state === 'waiting'; }).length]],
          [{ where: whereOf('added'), kicker: t('List'), title: name, text: [t('Brokerage companies sent to the admin from an offer. The request counted as usual; the admin approves the name.')], notes: [], charts: [],
             tables: [capped({ title: name, cols: [{ h: '#', w: 5, type: 'int' }, { h: t('Date'), w: 12, type: 'date' }, { h: t('Brokerage company'), w: 26 }, { h: t('Sales agent'), w: 18 }, { h: t('State today'), w: 22 }],
               rows: list.map(function (x, i) { return [i + 1, B.dateOf(x.d), x.name, TEAM[x.m] ? TEAM[x.m].name : '', addedState(x)]; }) })] }]);
      }
      if (kind === 'effective') {
        name = t('Effective companies'); list = companyMatches('effective');
        return makeReport(name, t('Companies'), inList(list), listTiles(name, list), [secRank('effective', name, t('Brought at least one meeting in the dates shown.'), list)], stateDonut());
      }
      if (kind === 'nomeet') {
        name = t('Many requests, no meeting'); list = companyMatches('nomeet');
        return makeReport(name, t('Companies'), inList(list), listTiles(name, list), [secRank('nomeet', name, t('Six or more requests in the last 30 days, and no meeting recorded yet.'), list)], stateDonut());
      }
      if (kind === 'deals') {
        name = t('Reservations and contracts');
        return makeReport(name, t('Results'), t('{a}, {b} and {c} in these dates.', { a: count(n.reservation, 'reservation'), b: count(n.contract, 'contract'), c: count(n.cancel, 'cancellation') }), tilesOf(n).slice(2).concat(tilesOf(n).slice(0, 2)),
          [secFunnel(), secDeals(A.deals, name)].concat(n.cancel ? [secCancel(A.deals.filter(function (e) { return e.k === 'cancel'; }))] : []), funnelChart());
      }
      if (kind === 'cancels') {
        name = t('Cancelled reservations'); list = A.deals.filter(function (e) { return e.k === 'cancel'; });
        return makeReport(name, t('Results'), t('{x} recorded in these dates.', { x: count(list.length, 'cancellation') }), [[name, list.length], [t('Reservations'), n.reservation], [t('Contracts'), n.contract]], [secCancel(list)]);
      }
      if (kind === 'team') {
        return makeReport(t('Whole team'), t('Full analysis'),
          t('{a} from {b} in these dates: {c}, {d} and {e}.', { a: count(n.special, 'special'), b: count(A.asked.length, 'company'), c: count(n.meeting, 'meeting'), d: count(n.reservation, 'reservation'), e: count(n.contract, 'contract') }), tilesOf(n),
          [secHealth()].concat(A.move ? [secMovement()] : [], A.visits.length ? [secVisits(A.visits, t('Orientations and workshops'))] : [], [secTrend(teamWeeks(), t('Special requests, week by week'), t('Special requests each week'), A.prev ? [t('In these dates: {x}.', { x: vs(n.special, A.prev.special, A.prevBase) })] : []),
            secRank('active', t('Active companies'), STATE_TEXT.active, companyMatches('active')), secRank('quiet', STATE.quiet, STATE_TEXT.quiet, companyMatches('quiet')),
            secRank('inactive', STATE.inactive, STATE_TEXT.inactive, companyMatches('inactive')), secRank('never', STATE.never, STATE_TEXT.never, companyMatches('never')),
            secRank('effective', t('Effective companies'), t('Brought at least one meeting in the dates shown.'), companyMatches('effective')),
            secRank('nomeet', t('Many requests, no meeting'), t('Six or more requests in the last 30 days, and no meeting recorded yet.'), companyMatches('nomeet')),
            secFunnel(), secTeam(), secDeals(A.deals, t('Reservations and contracts'))])
            .concat(n.cancel ? [secCancel(A.deals.filter(function (e) { return e.k === 'cancel'; }))] : []).concat([secLog(A.list, t('All activity'))]), funnelChart());
      }
      if (kind === 'before') return report243(arg);
      if (kind === 'person') {
        p = A.people.filter(function (x) { return x.id === +arg; })[0]; if (!p) return null;
        mine = A.list.filter(function (e) { return e.m === p.id || e.m2 === p.id; });
        var comps = distinct(mine.filter(function (e) { return e.k === 'offer'; }), 'c').map(function (i) { var ev = mine.filter(function (e) { return e.c === i; }), tn = tally(ev, p.id); return { c: book[i], n: tn }; }).sort(function (a, b) { return b.n.special - a.n.special; });
        var post = mine.filter(function (e) { return e.ch === 'post'; }).length, pdf = mine.filter(function (e) { return e.ch === 'pdf'; }).length;
        var mineDeals = mine.filter(function (e) { return e.k === 'reservation' || e.k === 'contract' || e.k === 'cancel'; });
        var secs = [secTrend(personWeeks(p.id), t('Offers, week by week'), t('Offers sent each week')),
          { kicker: t('Companies'), title: t('The companies {name} worked with', { name: p.name.split(' ')[0] }), text: [t('Ranked by special requests in these dates. Figures are this sales agent’s own.')], notes: [t('Sent as {a} and {b}', { a: count(post, 'post'), b: count(pdf, 'pdf') }) + '.'],
            charts: comps.length ? [{ type: 'hbar', title: t('Special requests, by company'), rows: comps.slice(0, 10).map(function (x) { return [x.c.name, x.n.special, x.n.meeting ? count(x.n.meeting, 'meeting') : '', SCOL[x.c.state] === PAL.light ? PAL.slate : SCOL[x.c.state]]; }) }] : [],
            tables: [{ title: t('Companies'), cols: [{ h: '#', w: 5, type: 'int' }, { h: t('Brokerage company'), w: 30 }, { h: t('State today'), w: 14 }, { h: t('Special requests'), w: 12, type: 'int' }, { h: t('Meetings'), w: 12, type: 'int' }, { h: t('Reservations'), w: 12, type: 'int' }, { h: t('Contracts'), w: 12, type: 'int' }, { h: t('Sales, EGP'), w: 18, type: 'money' }],
              rows: comps.map(function (x, i) { return [i + 1, x.c.name, STATE[x.c.state], x.n.special, x.n.meeting, x.n.reservation, x.n.contract, x.n.value]; }) }] }];
        if (mineDeals.length) secs.push(secDeals(mineDeals, t('Reservations and contracts'), true));
        var lost = book.filter(function (c) { return c.who12.length && c.who12[0].m === p.id && (c.state === 'quiet' || c.state === 'inactive'); }).sort(function (a, b) { return b.total - a.total; });
        if (lost.length) secs.push({ kicker: t('Companies'), title: t('Gone quiet or inactive with {name}', { name: p.name.split(' ')[0] }), text: [t('Companies this sales agent handled most, with no request for two weeks or more. They are not in the list above, because they did not ask in these dates.')], notes: [], charts: [], tables: [leanTable(t('Gone quiet or inactive'), lost)] });
        var MG = managers243(p.id, mine), had = preAll.filter(function (e) { return e.m === p.id || e.m2 === p.id; });   /* build 47 */
        if (MG.length) secs.splice(1, 0, { kicker: t('Managers'), title: t('With each manager'), text: [t('Each entry counts for the manager of its day.')], notes: [], charts: [],
          tables: [{ title: t('With each manager'), cols: [{ h: t('Manager'), w: 24 }, { h: t('Dates'), w: 24 }, { h: t('Special requests'), w: 11, type: 'int' }, { h: t('Broadcasts'), w: 12, type: 'int' }, { h: t('Meetings'), w: 11, type: 'int' }, { h: t('Contracts'), w: 11, type: 'int' }, { h: t('Sales, EGP'), w: 16, type: 'money' }],
            rows: MG.map(function (g) { return [g.name || t('No manager'), span243(g.l), g.n.special, g.n.broadcast, g.n.meeting, g.n.contract, g.n.value]; }) }] });
        if (had.length) secs[0].notes.push(t('{n} earlier entries were made before your team and are not counted here.', { n: had.length }));
        secs.push(secLog(mine, t('Activity')));
        return makeReport(p.name, t('Sales agent'), t('{name} sent {a} to {b} and {c} in these dates.', { name: p.name, a: count(p.n.special, 'special'), b: count(p.companies, 'company'), c: count(p.n.broadcast, 'broadcast') }),
          [[t('Special requests'), p.n.special], [t('Broadcasts'), p.n.broadcast], [t('Companies'), p.companies], [t('Meetings'), p.n.meeting], [t('Reservations'), p.n.reservation], [t('Contracts'), p.n.contract], [t('Cancelled reservations'), p.n.cancel], [t('Sales, EGP'), p.n.value, 'money']], secs, funnelChart(p.n));
      }
      /* build 230: sales agents side by side, the figures chosen in the pop-up (cmp:<ids joined by .>:<all|res|co|work>) */
      if (kind === 'cmp') {
        var cp = arg.split(':'), ppl = cmpPeople(cp[0].split('.').map(Number)), F = ppl.map(cmpFig), ms = cmpMs(cp[1] || 'all');
        if (ppl.length < 2) return null;
        name = t('Sales agents compared');
        var lead = cmpLead(ppl, F, ms), colour = function (i) { return CC[i % CC.length]; };
        var GRP = { res: t('Results'), co: t('Companies'), work: t('Activity') }, secs = [];
        ['res', 'co', 'work'].forEach(function (g) {
          var gm = ms.filter(function (m) { return m[2] === g; });
          if (!gm.length) return;
          secs.push({ kicker: t('Compare'), title: GRP[g], text: [t('Each sales agent’s own figures in these dates; a split contract is half to each. Active companies are as of today.')], notes: [],
            charts: gm.filter(function (m) { return m[0] !== 'ratio'; }).slice(0, 2).map(function (m) { return { type: 'hbar', keepZero: true, title: m[1], fmt: m[0] === 'sales' ? money : undefined, rows: ppl.map(function (p, i) { return [p.name, F[i][m[0]] || 0, '', colour(i)]; }) }; }),
            tables: [{ title: GRP[g], cols: [{ h: t('Sales agent'), w: 24 }].concat(gm.map(function (m) { return { h: m[1], w: 14, type: m[0] === 'sales' ? 'money' : m[0] === 'ratio' ? undefined : 'int' }; })),
              rows: ppl.map(function (p, i) { return [p.name].concat(gm.map(function (m) { var v = F[i][m[0]]; return m[0] === 'ratio' ? (v === null ? '' : String(Math.round(v * 10) / 10)) : v; })); }) }] });
        });
        return makeReport(name, t('Sales agents'), lead, ppl.map(function (p, i) { return [t('{name} · special requests', { name: p.name }), F[i].special]; }), secs,
          { type: 'hbar', keepZero: true, title: t('Special requests'), rows: ppl.map(function (p, i) { return [p.name, F[i].special, '', colour(i)]; }) });
      }
      if (kind === 'company') {
        c = book[+arg]; if (!c) return null;
        var all = events.filter(function (e) { return e.c === c.id; }), who = {}, asks = {};
        all.forEach(function (e) { if (e.k === 'offer') { who[e.m] = (who[e.m] || 0) + 1; asks[e.p] = (asks[e.p] || 0) + 1; } });
        var cn = A.byC[c.id], pc = [PAL.black, PAL.orange, PAL.slate, PAL.green, PAL.yellow];
        return makeReport(c.name, t('Company'), t('{state} with your team · {ago}', { state: STATE[c.state], ago: ago(c) }),
          [[t('State today'), STATE[c.state], 'text'], [t('Special requests'), cn.special], [t('Meetings'), cn.meeting], [t('Reservations'), cn.reservation], [t('Contracts'), cn.contract], [t('Sales, EGP'), cn.value, 'money'], [t('Requests in all'), c.total], [t('Cancelled reservations'), cn.cancel]],
          [secTrend(companyWeeks(c.id), t('Requests to your team, week by week'), t('Special requests each week')),
            { kicker: t('The team'), title: t('Who in your team, and what it asks for'), text: [t('Since the first entry, your team only.')], notes: [],
              charts: [{ type: 'hbar', title: t('Special requests, by sales agent'), rows: Object.keys(who).sort(function (a, b) { return who[b] - who[a]; }).map(function (m) { return [TEAM[m].name, who[m], '', PAL.black]; }) },
                { type: 'donut', title: t('Asks for'), centre: t('requests'), rows: Object.keys(asks).sort(function (a, b) { return asks[b] - asks[a]; }).map(function (k, i) { return [prod(k), asks[k], pc[i % pc.length]]; }) }], tables: [] },
            secLog(all, t('The whole history'))], funnelChart(cn));
      }
      if (kind === 'movement' && A.move) return makeReport(t('Movement'), t('Companies'), t('{a} moved up, {b} moved down, {c} not moving.', { a: count(moveCount(A.move.up), 'company'), b: moveCount(A.move.down), c: moveCount(A.move.still) }),
        [[t('Moved up'), moveCount(A.move.up)], [t('Moved down'), moveCount(A.move.down)], [t('Not moving'), moveCount(A.move.still)], [t('Orientations'), n.orientation], [t('Workshops'), n.workshop]], [secMovement()].concat(A.visits.length ? [secVisits(A.visits, t('Orientations and workshops'))] : []), secMovement().charts[0]);
      if (kind === 'visits') return makeReport(t('Orientations and workshops'), t('What the team did'), t('{a} and {b} in these dates.', { a: count(n.orientation, 'orientation'), b: count(n.workshop, 'workshop') }),
        [[t('Orientations'), n.orientation], [t('Led to a request'), A.led.orientation], [t('Workshops'), n.workshop], [t('Led to a meeting'), A.led.workshop]], [secVisits(A.visits, t('Orientations and workshops'))]);
      if (kind === 'fresh') { name = t('New companies'); list = companyMatches('fresh'); return makeReport(name, t('Companies'), t('{x} asked your team for the first time in these dates.', { x: count(list.length, 'company') }), listTiles(name, list), [secRank('fresh', name, t('The first request to your team falls in these dates.'), list)]); }
      if (kind === 'tile' && TILE[arg]) {
        name = TILE[arg]; list = tileList(arg);
        if (arg === 'orientation' || arg === 'workshop') return makeReport(name, t('What the team did'), t('{a} of {b} were followed by a request or a meeting.', { a: list.filter(function (x) { return x.f.ok; }).length, b: list.length }),
          [[name, list.length], [arg === 'orientation' ? t('Led to a request') : t('Led to a meeting'), A.led[arg]]], [secVisits(list, name)]);
        if (arg === 'asked') return makeReport(name, t('Companies'), t('{x} asked your team in these dates.', { x: count(list.length, 'company') }), listTiles(name, list), [secRank('all', name, t('Ranked by special requests in these dates.'), list)]);
        /* build 145: the download of the Special requests sheet holds what the sheet holds: special requests */
        if (arg === 'offers') { name = t('Special requests'); list = list.filter(function (e) { return e.c !== null; });
          return makeReport(name, t('Activity'), t('{a} from {b} in these dates.', { a: count(n.special, 'special'), b: count(A.asked.length, 'company') }), tilesOf(n).filter(function (x) { return x[0] !== t('Broadcasts'); }), [secTrend(teamWeeks(), t('Special requests, week by week'), t('Special requests each week')), secTeam(), secLog(list, name)], funnelChart()); }
        if (arg === 'meeting') return makeReport(name, t('Activity'), t('{x} recorded in these dates.', { x: count(list.length, 'meeting') }), tilesOf(n).slice(1).concat(tilesOf(n).slice(0, 1)), [secFunnel(), secLog(list, name)]);
        return makeReport(name, t('Results'), arg === 'reservation' ? t('{a} and {b} in these dates.', { a: count(n.reservation, 'reservation'), b: count(n.cancel, 'cancellation') }) : t('{x} in this list.', { x: list.length }), tilesOf(n).slice(2).concat(tilesOf(n).slice(0, 2)), [secDeals(list, name, arg !== 'contract' && arg !== 'deals')]);
      }
      return null;
    }

    /* ---- handing the file over ----
       jsPDF and the fonts are fetched on the first PDF, not with the page, in one parallel batch. The
       Arabic faces, the shaper and jsPDF's disarm are fetched only when the report holds an Arabic letter
       (a brokerage's name is enough). The test is built from code points: an escape typed into an editing
       tool can land in the file as the raw character. */
    var ARABIC = new RegExp('[' + String.fromCharCode(0x0600) + '-' + String.fromCharCode(0x06FF) + ']');
    var V = '?v=' + ((typeof CONFIG !== 'undefined' && CONFIG.build) || 0), got = {};
    function once(key, make) { if (!got[key]) got[key] = make().catch(function (e) { delete got[key]; throw e; }); return got[key]; }
    function script(src) { return once('s:' + src, function () { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src + V; s.onload = ok; s.onerror = function () { no(new Error('Could not load ' + src)); }; document.head.appendChild(s); }); }); }
    function b64(u8) { var s = '', CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
    function bytes(src) { return once('b:' + src, function () { return fetch(src + V).then(function (r) { if (!r.ok) throw new Error(src + ' answered ' + r.status); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); }); }); }
    var FACES = { en: [['normal', 'Montserrat-Regular.ttf', 'Manrope'], ['medium', 'Montserrat-Medium.ttf', 'ManropeMedium'], ['semi', 'Montserrat-SemiBold.ttf', 'ManropeSemi']]   /* ELIWAH: Montserrat under Main Marks' family names */,
      ar: [['normal', 'IBMPlexSansArabic-Regular.ttf', 'PlexArabic'], ['medium', 'IBMPlexSansArabic-Medium.ttf', 'PlexArabicMedium'], ['semi', 'IBMPlexSansArabic-SemiBold.ttf', 'PlexArabicSemi']] };
    function pdfBlob(rep) {
      var arabic = AR || ARABIC.test(JSON.stringify(rep)), files = [];
      (arabic ? ['en', 'ar'] : ['en']).forEach(function (lang) { FACES[lang].forEach(function (f) { files.push([lang].concat(f)); }); });
      return Promise.all([script('vendor/jspdf.umd.min.js'), script('js/mm/report.js'), arabic ? script('js/arabic.js') : null, arabic ? script('js/pdf.js') : null,
        Promise.all(files.map(function (f) { return bytes('vendor/fonts/' + f[2]); })), bytes('img/eliwah-report-logo.png').catch(function () { return null; })]).then(function (r) {
        var fonts = files.map(function (f, i) { return { lang: f[0], weight: f[1], file: f[2], family: f[3], base64: b64(r[4][i]) }; });
        var png = r[5], logo = null;
        if (png && png[1] === 0x50) { var dv = new DataView(png.buffer, png.byteOffset, png.byteLength); logo = { data: 'data:image/png;base64,' + b64(png), w: dv.getUint32(16), h: dv.getUint32(20) }; }
        return MM.report.build({ jsPDF: window.jspdf.jsPDF, arabic: MM.arabic, disarm: MM.pdf && MM.pdf.disarm, fonts: fonts, report: rep, hasArabicText: arabic, logo: logo }).output('blob');
      });
    }
    /* build 153: inside the demo's phone frame (the claude.ai link, where a plain download does nothing)
       a PDF opens in the frame's own viewer and any other file is saved through it (demo.html MMview,
       MMsave). True when the frame took it. */
    function viaFrame(blob, file) {
      try {
        var w = window.parent, hook = w && w !== window && w[/\.pdf$/i.test(file) ? 'MMview' : 'MMsave'];
        return typeof hook === 'function' && hook(blob, file) === true;
      } catch (e) { return false; }
    }
    function save(blob, file) {
      if (viaFrame(blob, file)) return true;
      var a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      return false;
    }
    function download(key, as, btn) {
      /* a company's file says its whole history: the older entries are read first */
      var its = /^company:(\d+)$/.exec(key), co = its && book[+its[1]];
      if (co && co.past && B.olderOf) { toast(t('Reading the older entries…')); return B.olderOf(co.id).then(function () { load(); refresh(); compute(); download(key, as, btn); }, function () { toast(t('The older entries could not be read. Check the signal and try again.')); }); }
      var rep = key === 'rp' ? rpReport() : describe(key);   /* build 230: the chooser's report, as it is on screen */
      if (!rep) return;
      if (ADM) { H.make(rep, as, btn, { from: iso(period.from), to: iso(period.to) }); return; }
      var file = 'Eliwah Group - Team Pulse - ' + String(rep.title).replace(/[\\\/:*?"<>|]/g, ' ').trim() + ' - ' + iso(period.from) + (period.from === period.to ? '' : ' to ' + iso(period.to)) + (B.demo ? ' - DEMO.' : '.');
      var failed = function () { toast(t('The file could not be made. Try again.')); };
      if (as === 'xlsx') {
        try { if (!save(new Blob([MM.xlsx.workbook(rep)], { type: MM.xlsx.type }), file + 'xlsx')) toast(t('Downloaded as Excel: {name}', { name: rep.title })); } catch (e) { failed(); }
        return;
      }
      if (btn) { if (btn.disabled) return; btn.disabled = true; btn.classList.add('busy'); }
      toast(t('Preparing the PDF…'));
      pdfBlob(rep).then(function (blob) { if (!save(blob, file + 'pdf')) toast(t('Downloaded as PDF: {name}', { name: rep.title })); }, function (e) { if (window.console) console.error(e); failed(); })
        .then(function () { if (btn) { btn.disabled = false; btn.classList.remove('busy'); } });
    }
    /* for checks: the description and the file, without a click */
    if (!ADM) MM.managerReports = { describe: describe, pdfBlob: pdfBlob };

    /* ---- BUILD 230: COMPARE SALES AGENTS, AND MAKE A REPORT -------------------------------------------
       Muhanad, 7 Dec 2026, manager round 1: "compare agents pop-up" and "calmer Analysis tab". Page 00, rule 12:
       the user chooses what a report holds (who against whom, which dates, which figures) in a glass pop-up and
       sees it before the file is made. The compare design is the one in his 29 Nov mock: up to four sales agents,
       each in a colour, one sentence saying who leads on what, then the figures side by side.

       BOTH READ A, the page's own figures for its dates, so the pop-up says what the page says; a date chosen in
       the pop-up is the page's date as well. A split contract is half its value to each (tally). The sales agents
       are this page's own (A.people): a manager compares only his team, the database decides the rest.
       Every report the old Analysis list offered is still one of the choices of "Make a report". */
    var CC = ['#A8D957', '#2FBF8F', '#7FB2FF', '#F2C037'], POP = null, CMP = { ids: [], what: 'all' }, RP = { key: 'team', who: null, off: {} };
    /* his three measures first (page 02, Q4: sales, active companies, effective companies), then the work behind them */
    var MS = [['sales', t('Sales, EGP'), 'res'], ['contract', t('Contracts'), 'res'], ['reservation', t('Reservations'), 'res'],
      ['active', t('Active companies today'), 'co'], ['eff', t('Effective companies'), 'co'], ['companies', t('Companies that asked'), 'co'], ['fresh', t('New companies'), 'co'],
      ['special', t('Special requests'), 'work'], ['meeting', t('Meetings'), 'work'], ['ratio', t('Requests for one meeting'), 'work', true], ['orientation', t('Orientations'), 'work'], ['workshop', t('Workshops'), 'work'], ['broadcast', t('Broadcasts'), 'work']];
    var CWH = [['all', t('All')], ['res', t('Results')], ['co', t('Companies')], ['work', t('Activity')]];
    function cmpMs(what) { return MS.filter(function (m) { return what === 'all' || m[2] === what; }); }
    function cmpFig(p) {
      var mine = A.list.filter(function (e) { return e.m === p.id || e.m2 === p.id; }), n = p.n, by = opened();
      /* active with this sales agent: asked him for an offer in the last two weeks (the app's active rule), as of today */
      var act = distinct(events.filter(function (e) { return !e.wait && e.k === 'offer' && e.c !== null && e.m === p.id && e.d < 14; }), 'c').length;
      return { sales: n.value, contract: n.contract, reservation: n.reservation, active: act, eff: distinct(mine.filter(function (e) { return e.k === 'meeting'; }), 'c').length,
        companies: p.companies, fresh: (by[p.id] || []).length, special: n.special, meeting: n.meeting, ratio: n.meeting ? n.special / n.meeting : null,
        orientation: n.orientation, workshop: n.workshop, broadcast: n.broadcast };
    }
    function cmpShow(k, v) { return v === null ? '–' : k === 'sales' ? money(v) : k === 'ratio' ? String(Math.round(v * 10) / 10) : String(v); }
    function cmpPeople(ids) { return ids.map(function (id) { return A.people.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean); }
    function firstName(p) { var w = String(p.name).trim().split(' ').filter(Boolean); return w.length > 1 && (w[0].length <= 3 || /^(abd|abdel|abu|el|al)$/i.test(w[0])) ? w[0] + ' ' + w[1] : w[0]; }
    /* who is ahead on each figure: one clear best, never a tie and never all nothing */
    function cmpLead(ppl, F, ms) {
      var wins = ppl.map(function () { return []; });
      ms.forEach(function (m) {
        var best = null, at = -1, tie = false;
        F.forEach(function (f, i) { var v = f[m[0]]; if (v === null) return; if (best === null || (m[3] ? v < best : v > best)) { best = v; at = i; tie = false; } else if (v === best) tie = true; });
        if (at >= 0 && !tie && (m[3] || best > 0)) { wins[at].push((m[0] === 'sales' ? t('Sales') : m[1]).toLowerCase()); m.win = at; } else m.win = -1;
      });
      var said = ppl.map(function (p, i) {
        if (!wins[i].length) return '';
        var w = wins[i].slice(0, 2).join(t(' and '));   /* two at most: the bars say the rest */
        return t('{name} leads on {what}.', { name: firstName(p), what: w });
      }).filter(Boolean);
      return said.length ? said.join(' ') : t('Level on every figure in these dates.');
    }
    function dateChips(attr) {
      return '<div class="chips slide" role="group" aria-label="' + esc(t('Dates')) + '">' + PERIODS.filter(function (p) { return p[0] !== 'c' || period.key === 'c'; }).map(function (p) {
        return '<button class="chip" type="button" ' + attr + '="' + p[0] + '" aria-pressed="' + (period.key === p[0]) + '">' + (p[0] === 'c' ? periodName() : p[1]) + '</button>'; }).join('') + '</div>';
    }
    function cmpBody() {
      var ppl = cmpPeople(CMP.ids), F = ppl.map(cmpFig), ms = cmpMs(CMP.what), say = ppl.length < 2 ? t('Choose at least two.') : cmpLead(ppl, F, ms), body = '';
      var pick = A.people.map(function (p) { var i = CMP.ids.indexOf(p.id); return '<button class="chip' + (i >= 0 ? ' on230' : '') + '" type="button" data-cmpid="' + p.id + '" aria-pressed="' + (i >= 0) + '"' + (i >= 0 ? ' style="--c:' + CC[i] + '"' : '') + '>' + (i >= 0 ? '<i class="dot" style="background:' + CC[i] + '"></i>' : '') + esc(p.name) + '</button>'; }).join('');
      if (ppl.length === 2) {
        body = '<div class="vs230"><div class="vs-h">' + ppl.map(function (p, i) { return '<b style="color:' + CC[i] + '">' + esc(firstName(p)) + '</b>'; }).join('') + '</div>' + ms.map(function (m) {
          var a = F[0][m[0]], b = F[1][m[0]], mx = Math.max(a || 0, b || 0) || 1;
          return '<div class="vs-r"><span class="vs-l">' + m[1] + '</span><div class="vs-two">' + [a, b].map(function (v, i) {
            return '<div><b' + (m.win === i ? ' class="lead230"' : '') + '>' + cmpShow(m[0], v) + '</b><i style="width:' + Math.max(3, (v || 0) / mx * 100) + '%;background:' + CC[i] + '"></i></div>'; }).join('') + '</div></div>';
        }).join('') + '</div>';
      } else if (ppl.length > 2) {
        body = '<div class="vs230">' + ms.map(function (m) {
          var mx = Math.max.apply(null, F.map(function (f) { return f[m[0]] || 0; })) || 1;
          return '<div class="vs-r"><span class="vs-l">' + m[1] + '</span>' + ppl.map(function (p, i) {
            return '<div class="vs-hb"><span>' + esc(firstName(p)) + '</span><i style="width:' + Math.max(3, (F[i][m[0]] || 0) / mx * 100) + '%;background:' + CC[i] + '"></i><b' + (m.win === i ? ' class="lead230"' : '') + '>' + cmpShow(m[0], F[i][m[0]]) + '</b></div>'; }).join('') + '</div>';
        }).join('') + '</div>';
      }
      return '<div><h3>' + t('Compare sales agents') + '</h3><p class="role">' + rangeText() + '</p></div>' +
        '<p class="sec">' + t('Who') + ' <em>' + t('{a} of {b}', { a: ppl.length, b: 4 }) + '</em></p><div class="chips pick230">' + pick + '</div>' +
        '<p class="sec">' + t('Dates') + '</p>' + dateChips('data-popr') +
        '<div class="seg230" role="group" aria-label="' + esc(t('Figures')) + '">' + CWH.map(function (w) { return '<button type="button" data-cmpw="' + w[0] + '" aria-pressed="' + (CMP.what === w[0]) + '">' + w[1] + '</button>'; }).join('') + '</div>' +
        '<p class="say230" aria-live="polite">' + say + '</p>' + body +
        (ppl.length > 1 ? '<p class="note">' + t('Each sales agent’s own figures in these dates; a split contract is half to each. Active companies are as of today.') + '</p>' + dlBtn('cmp:' + CMP.ids.join('.') + ':' + CMP.what, t('Make the report')) : '');
    }
    /* the chooser: what the report is about, its dates, which of its pages it holds; what it says, before the file */
    var ABOUT = [['team', t('Whole team')], ['person', t('One sales agent')], ['state:active', t('Active companies')], ['state:quiet', t('Gone quiet')], ['state:inactive', t('Inactive')], ['state:never', t('Never asked')],
      ['effective', t('Effective')], ['nomeet', t('Many requests, no meeting')], ['fresh', t('New companies')], ['movement', t('Movement')], ['visits', t('Orientations and workshops')],
      ['deals', t('Reservations and contracts')], ['cancels', t('Cancelled reservations')]];
    if (!MY && TEAM.some(function (p) { return p.left; })) ABOUT.splice(2, 0, ['before', t('Worked with your team before')]);
    function rpKey() { return RP.key === 'person' ? (RP.who === null ? null : 'person:' + RP.who) : RP.key; }
    /* the report without the pages switched off; its tables and notes follow its pages, as makeReport makes them */
    function rpReport() {
      var key = rpKey(), rep = key ? describe(key) : null, keep;
      if (!rep) return null;
      keep = rep.sections.filter(function (s, i) { return !RP.off[i]; });
      if (keep.length === rep.sections.length) return rep;
      rep.sections = keep; rep.tables = []; rep.notes = rep.answer ? [rep.answer] : [];
      keep.forEach(function (s) { (s.notes || []).forEach(function (x) { rep.notes.push(x); }); (s.tables || []).forEach(function (tb) { if (!tb.pdfOnly) rep.tables.push(tb); }); });
      return rep;
    }
    function tileVal(x) { return x[2] === 'money' ? money(x[1]) : x[2] === 'text' ? esc(x[1]) : String(x[1]); }
    function tileName(x) { return x[2] === 'money' && x[0] === t('Sales, EGP') ? t('Sales') : x[0]; }
    function rpBody() {
      var key = rpKey(), all = key ? describe(key) : null, rep = rpReport();
      var about = ABOUT.map(function (a) { return '<button class="chip" type="button" data-rpk="' + a[0] + '" aria-pressed="' + (RP.key === a[0]) + '">' + a[1] + '</button>'; }).join('');
      var who = RP.key === 'person' ? '<p class="sec">' + t('Which sales agent') + '</p><div class="chips pick230">' + A.people.map(function (p) { return '<button class="chip" type="button" data-rpw="' + p.id + '" aria-pressed="' + (RP.who === p.id) + '">' + esc(p.name) + '</button>'; }).join('') + '</div>' : '';
      var shown = !key ? '<p class="say230">' + t('Choose a sales agent.') + '</p>'
        : !all ? '<p class="say230">' + (RP.key === 'movement' ? t('Choose a week or more') : t('Nothing in these dates.')) + '</p>'
        : '<p class="say230">' + esc(all.answer || '') + '</p><div class="kv">' + (all.summary || []).slice(0, 6).map(function (x) { return '<div><b>' + tileVal(x) + '</b><span>' + esc(tileName(x)) + '</span></div>'; }).join('') + '</div>' +
          (all.sections.length > 1 ? '<p class="sec">' + t('What it holds') + ' <em>' + t('{a} of {b} pages', { a: rep.sections.length, b: all.sections.length }) + '</em></p><div class="rows230">' + all.sections.map(function (s, i) {
            return '<button class="pg230" type="button" data-rps="' + i + '" aria-pressed="' + !RP.off[i] + '"><i aria-hidden="true"></i>' + esc(s.title) + '</button>'; }).join('') + '</div>' : '') +
          dlBtn('rp', t('Make the report'));
      return '<div><h3>' + t('Make a report') + '</h3><p class="role">' + rangeText() + '</p></div>' +
        '<p class="sec">' + t('About') + '</p><div class="chips">' + about + '</div>' + who +
        '<p class="sec">' + t('Dates') + '</p>' + dateChips('data-popr') + shown;
    }
    function popPaint() { var box = $('pop230'); if (box) box.innerHTML = POP === 'cmp' ? cmpBody() : rpBody(); }
    function openCmp(id) {
      var ids = A.people.map(function (p) { return p.id; });
      CMP.ids = id === undefined || id === null || ids.indexOf(id) < 0 ? ids.slice(0, 2) : [id].concat(ids.filter(function (x) { return x !== id; }).slice(0, 1));
      POP = 'cmp'; showSheet('<div id="pop230" class="pop230">' + cmpBody() + '</div>');
    }
    function openRp(key) { RP.key = key || RP.key; RP.off = {}; POP = 'rp'; showSheet('<div id="pop230" class="pop230">' + rpBody() + '</div>'); }
    /* a tap inside either pop-up; true when it was one */
    function popTap(x) {
      var d = x.dataset;
      if (d.cmpid !== undefined) {
        var id = +d.cmpid, i = CMP.ids.indexOf(id);
        if (i >= 0) CMP.ids.splice(i, 1); else if (CMP.ids.length >= 4) { toast(t('Four at most. Take one off first.')); return true; } else CMP.ids.push(id);
      } else if (d.cmpw) CMP.what = d.cmpw;
      else if (d.rpk) { RP.key = d.rpk; RP.off = {}; if (RP.key === 'person' && RP.who === null && A.people.length === 1) RP.who = A.people[0].id; }
      else if (d.rpw !== undefined) { RP.who = +d.rpw; RP.off = {}; }
      else if (d.rps !== undefined) {
        var all = describe(rpKey()), on = all ? all.sections.filter(function (s, j) { return !RP.off[j]; }).length : 0;
        if (RP.off[d.rps]) delete RP.off[d.rps]; else if (on > 1) RP.off[d.rps] = true; else { toast(t('A report keeps at least one page.')); return true; }
      } else if (d.popr) {
        if (d.popr === 'c' || d.popr === period.key) return true;
        var P = PERIODS.filter(function (p) { return p[0] === d.popr; })[0];
        var late = !!B.older && P[2] > SPAN;
        wide(P[2], function () { period.key = P[0]; period.from = P[2]; period.to = P[3]; menuOpen = false; RP.off = {}; compute(); draw(true); if (late) popPaint(); });
        if (late) return true;
      } else return false;
      var y = $('sheet') ? $('sheet').scrollTop : 0;
      popPaint();
      if ($('sheet')) $('sheet').scrollTop = y;
      return true;
    }

    /* ---- CUSTOM DATES IN A GLASS CALENDAR (build 190; Muhanad, 2026-11-20: "when the user click on it a
       glassy calender pop up opens and he can select the dates"). A month at a time, the week from Saturday
       (his rule), only the days there are entries for (today back to the first one). First tap = one day, second
       tap = the other end (either order); "Show these dates" applies them. Days are counted as "days ago",
       as everywhere in this file. */
    function openCal() {
      var s1 = period.key === 'c' ? period.from : null, s2 = period.key === 'c' ? period.to : null;
      var shown = B.dateOf(s2 !== null ? s2 : 0); shown = new Date(shown.getFullYear(), shown.getMonth(), 1);
      var REACH = Math.max(SPAN, B.first || 0), first = B.dateOf(REACH), last = B.dateOf(0);
      var DAYS = AR ? ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'];
      var box = document.createElement('div');
      box.className = 'cal190';
      box.innerHTML = '<div class="cal190-dim"></div><div class="cal190-card" role="dialog" aria-modal="true" aria-label="' + esc(t('Custom dates')) + '"></div>';
      var card = box.querySelector('.cal190-card');
      function lo() { return s2 === null ? s1 : Math.max(s1, s2); }
      function hi() { return s2 === null ? s1 : Math.min(s1, s2); }
      function paint() {
        var y = shown.getFullYear(), m = shown.getMonth(), n = new Date(y, m + 1, 0).getDate();
        var lead = (new Date(y, m, 1).getDay() + 1) % 7;          /* Saturday first */
        var canBack = new Date(y, m, 1) > first, canOn = new Date(y, m + 1, 1) <= last;
        var head = s1 === null ? t('Choose the first day') : s2 === null ? fmt(s1) + ' · ' + t('now choose the last day') : (lo() === hi() ? fmt(lo()) : fmt(lo()) + ' – ' + fmt(hi()));
        var cells = '';
        for (var i = 0; i < lead; i++) cells += '<span></span>';
        for (var d = 1; d <= n; d++) {
          var ago = B.agoOf(new Date(y, m, d)), off = ago < 0 || ago > REACH;
          var cls = 'cal190-d';
          if (!off && s1 !== null) {
            if (ago === lo() || ago === hi()) cls += ' is-end';
            else if (s2 !== null && ago < lo() && ago > hi()) cls += ' is-in';
          }
          if (ago === 0) cls += ' is-today';
          cells += '<button type="button" class="' + cls + '" data-ago="' + ago + '"' + (off ? ' disabled' : '') + '>' + (AR ? d.toLocaleString('ar-EG') : d) + '</button>';
        }
        card.innerHTML = '<p class="cal190-k">' + t('Custom dates') + '</p><p class="cal190-sel" aria-live="polite">' + head + '</p>' +
          '<div class="cal190-mon"><button type="button" class="cal190-nav" data-nav="-1"' + (canBack ? '' : ' disabled') + ' aria-label="' + esc(t('Previous month')) + '">' + (AR ? '›' : '‹') + '</button>' +
          '<b>' + shown.toLocaleDateString(AR ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric' }) + '</b>' +
          '<button type="button" class="cal190-nav" data-nav="1"' + (canOn ? '' : ' disabled') + ' aria-label="' + esc(t('Next month')) + '">' + (AR ? '‹' : '›') + '</button></div>' +
          '<div class="cal190-grid">' + DAYS.map(function (x) { return '<i>' + x + '</i>'; }).join('') + cells + '</div>' +
          '<div class="cal190-acts"><button type="button" class="cal190-no">' + t('Cancel') + '</button><button type="button" class="cal190-go"' + (s1 === null ? ' disabled' : '') + '>' + t('Show these dates') + '</button></div>';
      }
      function close() {
        box.classList.remove('in');
        document.removeEventListener('keydown', key);
        setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 220);
      }
      function key(e) { if (e.key === 'Escape') close(); }
      box.addEventListener('click', function (e) {
        var el = e.target.closest('button');
        if (e.target.classList.contains('cal190-dim')) return close();
        if (!el || el.disabled) return;
        if (el.dataset.nav) { shown = new Date(shown.getFullYear(), shown.getMonth() + (+el.dataset.nav), 1); return paint(); }
        if (el.dataset.ago !== undefined) {
          var a = +el.dataset.ago;
          if (s1 === null || s2 !== null) { s1 = a; s2 = null; } else s2 = a;
          return paint();
        }
        if (el.classList.contains('cal190-no')) return close();
        if (el.classList.contains('cal190-go')) {
          var a1 = lo(), a2 = hi();
          close(); wide(a1, function () { period.key = 'c'; period.from = a1; period.to = a2; menuOpen = false; compute(); draw(); });
        }
      });
      document.addEventListener('keydown', key);
      paint();
      document.body.appendChild(box);
      void box.offsetWidth;
      box.classList.add('in');
    }
    /* ROUND 1: dates that reach further back than the entries on this page. The older ones are read once (B.older), then the
       page is made again of all of them; no signal, and the dates stay as they were. */
    var widening = false;
    function wide(from, then) {
      if (!B.older || from <= SPAN) return then();
      if (widening) return;
      widening = true; toast(t('Reading the older entries…'));
      B.older().then(function () { widening = false; SPAN = B.span; load(); refresh(); then(); }, function () { widening = false; toast(t('The older entries could not be read. Check the signal and try again.')); });
    }
    function setPeriod(key) {
      if (key === 'c') { openCal(); return; }      /* build 190: the glass calendar */
      var P = PERIODS.filter(function (x) { return x[0] === key; })[0];
      wide(P[2], function () { period.key = key; period.from = P[2]; period.to = P[3]; menuOpen = false; compute(); draw(false); });
    }

    /* ---- BUILD 220, WHAT THE ADMIN PAGE GETS ------------------------------------------------------ */
    function dates() {
      return '<div class="chips slide adm-dates" role="group" aria-label="' + esc(t('Dates')) + '">' + PERIODS.map(function (p) { return '<button class="chip" type="button" data-r="' + p[0] + '" aria-pressed="' + (period.key === p[0]) + '">' + (p[0] === 'c' && period.key === 'c' ? periodName() : p[1]) + '</button>'; }).join('') + '</div>';
    }
    function tapped(e) {
      var hit = function (a) { return e.target.closest('[' + a + ']'); }, x;
      var why = e.target.closest('.why');
      [].forEach.call(document.querySelectorAll('.why[aria-expanded="true"]'), function (b) { if (b !== why) b.setAttribute('aria-expanded', 'false'); });
      if (why) { why.setAttribute('aria-expanded', why.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); return true; }
      /* build 230: the compare and report pop-ups */
      if ((x = e.target.closest('[data-cmpid],[data-cmpw],[data-rpk],[data-rpw],[data-rps],[data-popr]')) && popTap(x)) return true;
      if ((x = hit('data-cmp'))) { openCmp(x.dataset.cmp === '' ? null : +x.dataset.cmp); return true; }
      if ((x = hit('data-rp'))) { openRp(x.dataset.rp); return true; }
      if ((x = hit('data-corr'))) { closeGlass(); openCorr(x.dataset.corr); }
      else if ((x = hit('data-e'))) { closeGlass(); H.entry(x.dataset.e); }
      else if ((x = hit('data-dl'))) download(x.dataset.dl, x.dataset.as || 'pdf', x);
      else if ((x = hit('data-d'))) deckTo(x.dataset.dk || 'deck', +x.dataset.d, true);
      else if ((x = hit('data-step'))) openStep(+x.dataset.step);
      else if ((x = hit('data-all'))) { look.all[x.dataset.all] = true; drawMovement(); }
      else if ((x = hit('data-g'))) openGroup(x);
      else if ((x = hit('data-pd'))) pdTo(+x.dataset.pd);
      else if ((x = hit('data-w'))) { barPick(x); openGlass(x); }
      else if ((x = hit('data-c'))) { closeGlass(); openCompany(+x.dataset.c); }
      else if ((x = hit('data-m'))) openPerson(+x.dataset.m);
      else if ((x = hit('data-was'))) openBefore243(+x.dataset.was);
      else if ((x = hit('data-go')) && (x.dataset.go === 'direct' || x.dataset.go === 'added')) openExtra(x.dataset.go);
      else if ((x = hit('data-go'))) { look.filter = x.dataset.go; look.query = ''; closeSheet(); H.go('companies'); }
      else if ((x = hit('data-tab'))) { closeSheet(); H.go(x.dataset.tab); }
      else if ((x = hit('data-s'))) openTile(x.dataset.s);
      else if ((x = hit('data-f'))) {
        look.filter = x.dataset.f;
        [].forEach.call(x.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b === x)); });
        if ($('clist')) { $('clist').innerHTML = companyList(); listInit(); } else draw(true);
      }
      else if ((x = hit('data-r'))) setPeriod(x.dataset.r);
      else return false;
      return true;
    }
    if (ADM) {
      refresh(); compute();
      var cAt = function (uuid) { var i = B.atOf(uuid); return i === undefined ? null : book[i]; };
      return {
        home: function () { return SCREENS.home(); }, companies: function () { return SCREENS.companies(); }, team: function () { return SCREENS.team(); }, lists: function () { return SCREENS.analysis(); },
        dates: dates, range: rangeText, mounted: mounted, click: tapped, over: function (c) { barPick(c); }, find: function (q) { look.query = q; if ($('clist')) { $('clist').innerHTML = companyList(); listInit(); } },
        fit: function () { listFit(); deckFit(); }, esc: closeGlass, shutGlass: closeGlass, days: function () { return { from: iso(period.from), to: iso(period.to), all: false }; },
        sum: function () { return { now: A.tot, was: A.prev, days: period.from - period.to + 1 }; }, filter: function (f) { look.filter = f; look.query = ''; },
        company: function (uuid) { var c = cAt(uuid); if (c) openCompany(c.id); return !!c; },
        /* a company's report (js/admin-reports.js) carries what the manager's own report of it carries */
        parts: function (uuid) { var c = cAt(uuid), d; if (!c) return null; d = describeOf('company:' + c.id); return { state: STATE[c.state], ago: ago(c), sections: d.sections.slice(0, 2), weeks: companyWeeks(c.id) }; },
        bars: function (uuid) { var c = cAt(uuid), w; if (!c) return ''; w = companyWeeks(c.id); GB.r = { label: c.name, head: nm(c.name), who: '', kinds: true, c: w }; return bars(w, '', 'r') + (c.ev.some(isVisit) ? '<p class="note">' + t('{o} orientation · {w} workshop, in the week it took place.', { o: '<b>' + KIND.orientation.charAt(0) + '</b>', w: '<b>' + KIND.workshop.charAt(0) + '</b>' }) + '</p>' : ''); },
        /* for checks */
        _count: function () { return count4; }, _a: function () { return A; }, describe: describe, _period: function (k) { setPeriod(k); }
      };
    }

    /* ---- wiring ----------------------------------------------------------- */
    $('tab').innerHTML = TABS.map(function (x) { return '<button type="button" data-t="' + x[0] + '">' + svg(x[0]) + '<span>' + x[1] + '</span></button>'; }).join('');
    $('fab').innerHTML = svg('plus');
    $('tab').hidden = false;
    if (MY) $('tab').classList.add('three');
    /* a salesperson's first tab is the sales app itself, which is another page */
    $('tab').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t === 'offer') { location.href = 'projects.html'; return; }
      var go = function () { look.tab = b.dataset.t; menuOpen = false; closeSheet(); draw(); };
      /* build 132: the heartbeat tapped from Profile plays the pulse too, and the page comes up after it */
      if (MY && b.dataset.t === 'my' && look.tab !== 'my') {
        [].forEach.call($('tab').children, function (x) { if (x === b) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
        if (pulse.again(go)) return;
      } else pulse.cancel();
      go();
    });
    $('veil').addEventListener('click', closeSheet);
    $('fab').addEventListener('click', function () { if (MY) { myRec.company = -1; openMyRecord(); } else if (B.add) openRecord(); });
    /* the record form checks a unit code as it is typed, and a corrected field clears the last refusal */
    /* build 135: the manager's form is checked the same way. `rFree` is only on a contract's form: the
       cancellation's own list of reservations (also `rR`) has no price to fill. */
    $('sheet').addEventListener('input', function (e) {
      if ($('rErr')) $('rErr').hidden = true;
      if (e.target.id === 'rU') checkUnit();
      else if (e.target.id === 'rV') delete e.target.dataset.auto;
    });
    $('sheet').addEventListener('change', function (e) { if ($('rErr')) $('rErr').hidden = true; if (e.target.id === 'rR' && $('rFree')) fromReservation(); if (e.target.id === 'rPl' && $('rPlO')) $('rPlO').hidden = e.target.value !== 'other'; if (/^r[DMS]$/.test(e.target.id)) meetAsk(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (!closeGlass()) closeSheet(); }
      /* build 136: an entry in a feed is a row that opens; the keyboard opens it too */
      else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-e]')) { e.preventDefault(); openEntry(e.target.dataset.e); }
    });
    /* a week's bar says what it holds when the pointer or the keyboard reaches it; a tap does the same */
    ['mouseover', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { var c = e.target.closest && e.target.closest('[data-w]'); if (c) barPick(c); }); });
    document.addEventListener('click', function (e) {
      var hit = function (a) { return e.target.closest('[' + a + ']'); };
      /* build 129: "sent 16 times" explains itself: a tap opens the words under it, a tap anywhere else closes them */
      var why = e.target.closest('.why');
      [].forEach.call(document.querySelectorAll('.why[aria-expanded="true"]'), function (b) { if (b !== why) b.setAttribute('aria-expanded', 'false'); });
      if (why) { why.setAttribute('aria-expanded', why.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); return; }
      /* build 230: the compare and report pop-ups */
      var pz = e.target.closest('[data-cmpid],[data-cmpw],[data-rpk],[data-rpw],[data-rps],[data-popr]');
      if (pz && popTap(pz)) return;
      /* ELIWAH BUILD 19: the inventory download (js/mm/invexport.js) */
      if (hit('data-inv')) { var ib = hit('data-inv'); if (ib.disabled) return; ib.disabled = true; ib.classList.add('busy'); toast(t('Reading the live lists…'));
        MM.invExport.download().then(function (file) { toast(t('Downloaded as Excel: {name}', { name: file })); }, function () { toast(t('The inventory could not be read. Try again.')); })
          .then(function () { ib.disabled = false; ib.classList.remove('busy'); }); return; }
      if (hit('data-cmp')) { openCmp(hit('data-cmp').dataset.cmp === '' ? null : +hit('data-cmp').dataset.cmp); return; }
      if (hit('data-rp')) { openRp(hit('data-rp').dataset.rp); return; }
      var d = hit('data-dl'), c = hit('data-c'), m = hit('data-m'), f = hit('data-f'), r = hit('data-r'), g = hit('data-go'), k = hit('data-k'), l = hit('data-lang');
      if (hit('data-scope-set')) { setScope(hit('data-scope-set').dataset.scopeSet); return; }
      if (hit('data-scope')) { openScope(); return; }
      if (hit('data-g186')) openGroup186(hit('data-g186').dataset.g186);
      else if (e.target.closest('#when, .dates186')) { menuOpen = !menuOpen; draw(true); }
      else if (e.target.closest('#rSave')) { if (MY) saveMyRecord(); else saveRecord(); }
      else if (hit('data-met')) meetPick(hit('data-met'));
      else if (hit('data-where')) pressOne(hit('data-where'));
      else if (hit('data-nomeet')) pressOne(hit('data-nomeet'));
      else if (e.target.closest('#out')) { MM.auth.signOut(); location.replace(MY ? 'login.html' : 'login.html?next=manager.html'); }
      else if (e.target.closest('#rmGo')) removeTeamEntry(e.target.closest('#rmGo').dataset.id);
      else if (e.target.closest('#hoGo')) doHandOver();
      else if (hit('data-hp')) pickHand(+hit('data-hp').dataset.hp);
      else if (hit('data-ho')) openHandOver(hit('data-ho').dataset.ho);
      else if (hit('data-sent')) openSent();
      else if (hit('data-pc')) pickChoose(+hit('data-pc').dataset.pc);
      else if (hit('data-rm')) removeEntry(hit('data-rm').dataset.rm);
      else if (hit('data-came') && typedNote() && B.answer) answerOffer(hit('data-came'));
      else if (hit('data-came')) recordFrom(hit('data-came').dataset.of, hit('data-came').dataset.came);
      else if (hit('data-rec')) { myRec.company = +hit('data-rec').dataset.rec; openMyRecord(); }
      else if (hit('data-corr')) { closeGlass(); openCorr(hit('data-corr').dataset.corr); }
      else if (hit('data-ans')) answerOffer(hit('data-ans'));
      else if (hit('data-fmlist')) openFmList();
      else if (hit('data-fmwho')) { fmL.who = hit('data-fmwho').dataset.fmwho; [].forEach.call(hit('data-fmwho').parentNode.children, function (x) { x.setAttribute('aria-pressed', String(x.dataset.fmwho === fmL.who)); }); fmListDraw(); }
      else if (hit('data-fmteam')) fmTeamTap(hit('data-fmteam').dataset.fmteam);
      else if (hit('data-fmwants')) openWants(hit('data-fmwants').dataset.fmwants);
      else if (hit('data-e')) { closeGlass(); fmFrom = hit('data-e').dataset.fw === undefined ? null : hit('data-e').dataset.fw; openEntry(hit('data-e').dataset.e); }
      else if (e.target.closest('#wipe')) { B.reset(); location.reload(); }
      else if (l) { if (l.dataset.lang !== MM.lang) MM.setLang(l.dataset.lang); }
      else if (d) download(d.dataset.dl, d.dataset.as || 'pdf', d);
      else if (hit('data-d')) deckTo(hit('data-d').dataset.dk || 'deck', +hit('data-d').dataset.d, true);
      else if (hit('data-step')) openStep(+hit('data-step').dataset.step);
      else if (hit('data-all')) { look.all[hit('data-all').dataset.all] = true; drawMovement(); }
      else if (hit('data-g')) openGroup(hit('data-g'));
      else if (hit('data-pd')) pdTo(+hit('data-pd').dataset.pd);
      else if (hit('data-w')) { barPick(hit('data-w')); openGlass(hit('data-w')); }
      else if (k && MY) { if ($('rC') && $('rC').value !== '') myRec.company = +$('rC').value; myRec.kind = k.dataset.k; openMyRecord(); }
      else if (k && B.add) { recKind = k.dataset.k; openRecord(); }
      else if (hit('data-wk')) openWeek(+hit('data-wk').dataset.wk);
      else if (c) openCompany(+c.dataset.c);
      else if (m) openPerson(+m.dataset.m);
      else if (hit('data-was')) openBefore243(+hit('data-was').dataset.was);
      else if (g && (g.dataset.go === 'direct' || g.dataset.go === 'added')) openExtra(g.dataset.go);
      else if (g && MY) openMyList(g.dataset.go);
      else if (g) { look.filter = g.dataset.go; look.query = ''; look.tab = 'companies'; menuOpen = false; closeSheet(); draw(); }
      else if (hit('data-tab')) { look.tab = hit('data-tab').dataset.tab; menuOpen = false; draw(); }
      else if (hit('data-s')) openTile(hit('data-s').dataset.s);
      /* a chip of the Companies list: the chip and the list change, nothing else is drawn again, so the row
         of chips stays where he slid it and the chip he tapped stays under his finger (Muhanad, 2026-10-11) */
      else if (f) {
        look.filter = f.dataset.f;
        [].forEach.call(f.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b === f)); });
        if ($('clist')) { $('clist').innerHTML = companyList(); listInit(); } else draw(true);
      }
      else if (r) setPeriod(r.dataset.r);
    });
    $('scr').addEventListener('change', function (e) {
      if (e.target.id !== 'dFrom' && e.target.id !== 'dTo') return;
      var a = agoOf($('dFrom').value), b = agoOf($('dTo').value);
      if (a === null || b === null) return;
      period.from = Math.max(a, b); period.to = Math.min(a, b);
      compute(); draw(true);
    });
    $('sheet').addEventListener('input', function (e) { if (e.target.id === 'fmQ') { fmL.q = e.target.value; fmListDraw(); } if (e.target.id === 'fmNote' && $('fmErr2')) $('fmErr2').hidden = true; });
    $('scr').addEventListener('input', function (e) { if (e.target.id === 'q') { look.query = e.target.value; $('clist').innerHTML = companyList(); listInit(); } });
    window.addEventListener('resize', listFit);
    window.addEventListener('resize', deckFit);
    /* build 138, the company found by typing: a letter un-chooses and lists the names; the list goes when
       he moves to another field of the form */
    $('sheet').addEventListener('input', function (e) { if (e.target.id === 'rCq') { $('rC').value = ''; pickList(); meetAsk(); } });
    $('sheet').addEventListener('focusin', function (e) {
      if (e.target.id === 'rCq') { if ($('rC').value === '') pickList(); }
      else if (!(e.target.closest && e.target.closest('#rCl'))) pickShut();
    });

    var asked = (location.hash || '').slice(1);
    if (SCREENS[asked] && (MY ? asked === 'my' || asked === 'profile' : asked !== 'my')) look.tab = asked;
    refresh(); compute(); draw();
    /* the plus button on the sales app's home lands here with the record form open */
    /* build 39 (Muhanad, 21 Dec 2026): the + on Quick offer lands here with the page's own animation, and Record slides up once it has gone.
       The mark is taken off the address so that a reload does not open Record again. */
    if (asked === 'record') pulse.after(function () {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* the address stays */ }
      if (MY) openMyRecord(); else if (B.add) openRecord();
    });
  }
}());
