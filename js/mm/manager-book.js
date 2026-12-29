/* ------------------------------------------------------------------
   Main Marks — the manager view's book of activity. A DEMO BOOK.

   WHAT IS REAL: the manager and his team (js/config.js `salesTeam`, from
   Main Marks' own sales structure), the brokerage companies (the list
   "Who is this offer for?" already uses), and every unit, size and price
   in a reservation or contract (a real available row of the inventory,
   at that row's own live price).

   WHAT IS INVENTED: that any of it happened. The app does not save a
   send yet, and nobody records a meeting anywhere, so the requests,
   broadcasts, meetings, reservations, contracts and cancellations are
   drawn from a fixed seed. The page says "demo figures" on every screen
   and DEMO on every download.

   THE SHAPE IS THE CONTRACT. One row of activity is one event:
     { id, k, c, m, m2, d, t, p, ch, u, area, v, why, end, endD, of }
     k    'offer' | 'meeting' | 'reservation' | 'contract' | 'cancel' | 'orientation' | 'workshop'
     c    company (index into `companies`); null on an offer = a broadcast
     m    salesperson (index into `team`); m2 = the one the deal is split with
     d    days ago; t = minute of that day
     p    unit type; ch = 'post' | 'pdf' (how an offer was sent)
     u    unit code; area in m2; v = price in EGP
     why  a cancellation's reason; of = the reservation it cancels, or, on a
          contract entered from a reservation, the reservation it closes
     made on an entry recorded on this phone: the day it was entered
     end  on a reservation: 'contract' | 'cancel' (never deleted, only marked)
     pl   on a contract (build 141): the payment plan it was signed on, by its id in the project's
          list, or 'other' for a special deal; pd = the down payment in per cent, py = the years.
          None of the three on a contract recorded before the plan was asked for.
   When the real store exists it hands js/manager.js this same object and
   nothing on the page changes.

   A MANAGER SEES HIS OWN TEAM ONLY (Muhanad, 2026-10-05). Main Marks is an
   open race: every company is open to every salesperson. This book holds
   one team's rows and nothing else, so the page cannot show another
   team's activity with a company, not even a count.

   WHEN. Everything is "days ago" from the real today, so the demo never
   goes stale. Friday is the day off: a row that lands on one moves to the
   Thursday before. Before 13:30 the demo clock reads 13:30, so the Today
   screen is not empty when the page is opened early in the morning.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';

  var MM = root.MM || (root.MM = {});
  var SPAN = 83;                                   /* the page opens on 12 weeks of entries. ROUND 1 (24 Dec 2026): what is older is
                                                      no longer forgotten. The store sums it up (mm_older: who asked, when, how far
                                                      it got), and the entries themselves are read when older dates are chosen
                                                      (B.older). Until then a company silent for 12 weeks read "Never asked". */
  var KEY = 'mm.manager.records.v1';               /* what was recorded on this phone */
  var GONE = 'mm.manager.removed.v1';              /* demo book only: what the manager removed on this phone (build 136) */
  var WHY = ['Client withdrew', 'Payment not made', 'Moved to another unit', 'Other'];
  /* ELIWAH (build 13): Eliwah's lines in place of Main Marks' (js/eliwah-units.js PRODUCT) */
  var PRODUCTS = ['Shops', 'Clinics', 'Offices', 'Service apartments'];
  /* ELIWAH BUILD 19 (his ask, 12 Dec 2026: "in the meeting section we should have the user able to select the project
     ... as there is multiple projects then he can select the type"): each project with the unit types it really has,
     from its own lines (js/eliwah-units.js PRODUCT). The store keeps the project on every entry (db/apply-09.js). */
  function projectList() {
    /* Eliwah's own settings: my.html and manager.html swap CONFIG for Main Marks' shape (js/mm-config.js) and keep
       Eliwah's as ELI_CONFIG */
    var E = root.ELI_CONFIG || (typeof CONFIG !== 'undefined' ? CONFIG : {});
    var list = (E.projects || []).filter(function (p) { return !p.soon; }), P =   /* build 40: a Coming soon project takes no meeting yet */ (root.ELI && root.ELI.PRODUCT) || {};
    return list.map(function (p) {
      var types = [];
      (p.lines || []).forEach(function (l) { var x = P[l.id] || l.name; if (x && types.indexOf(x) < 0) types.push(x); });
      return { id: p.id, name: p.name, products: types.length ? types : PRODUCTS.slice() };
    });
  }
  function projectName(id) { var p = projectList().filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }

  /* the sheet's Type and Floor -> the product a salesperson would name */
  function productOf(u) {
    if (u && u.product) return u.product;                      /* ELIWAH: the unit's own line (js/eliwah-units.js) */
    var type = String(u.type || '').toLowerCase();
    if (type === 'clinic') return 'Clinics';
    if (type === 'commercial') return 'Shops';
    if (type === 'admin') return 'Offices';
    return 'Service apartments';
  }

  function moray() {
    var list = (typeof CONFIG !== 'undefined' && CONFIG.projects) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === 'moray') return list[i];
    return null;
  }

  function build(inv) {
    var P = moray(), T = CONFIG.salesTeam;
    var companies = (P.brokerages || []).slice();
    var team = T.members.slice();
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var clock = new Date();
    var now = Math.max(clock.getHours() * 60 + clock.getMinutes(), 13 * 60 + 30);

    function dateOf(ago) { var d = new Date(today); d.setDate(d.getDate() - ago); return d; }
    function agoOf(date) { return Math.round((today - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 864e5); }

    /* the units a deal can sit on: available rows only, in a fixed order */
    var pool = {}, byCode = {}, free = {};
    inv.all.forEach(function (u) { byCode[String(u.code).toUpperCase()] = u; });
    inv.units.forEach(function (u) { free[String(u.code).toUpperCase()] = true; });
    inv.units.slice().sort(function (a, b) { return a.code < b.code ? -1 : a.code > b.code ? 1 : 0; }).forEach(function (u) {
      var p = productOf(u);
      (pool[p] || (pool[p] = [])).push(u);
    });
    var sold = PRODUCTS.filter(function (p) { return pool[p] && pool[p].length; });
    if (!sold.length || !companies.length || !team.length) throw new Error('Nothing to build the book from.');

    var seed = 20261005;
    function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
    function minute() { return ri(9 * 60, 20 * 60); }

    var events = [], n = 0, taken = {};
    function push(e) { e.id = 'g' + (n++); events.push(e); return e; }
    function deal(k, ci, m, d, p) {
      var list = pool[p] || pool[sold[0]], at = ri(0, list.length - 1), u = list[at], tries = 0;
      while (taken[u.code] && tries++ < list.length) u = list[(at + tries) % list.length];
      taken[u.code] = true;
      var e = { k: k, c: ci, m: m, d: d, t: minute(), p: productOf(u), u: u.code, area: u.area, v: u.listPrice || u.finalPrice };
      if (rnd() < .22) { var o = ri(0, team.length - 1); if (o !== m) e.m2 = o; }
      return push(e);
    }
    /* A RESERVATION CAN BE CANCELLED (Muhanad, 2026-10-06). The cancellation is its own row with its own
       date and reason; the reservation is kept and marked, never deleted, so the history stays true. */
    function cancelRow(rs, d, why, t) {
      rs.end = 'cancel'; rs.endD = d;
      return { k: 'cancel', of: rs.id, c: rs.c, m: rs.m, m2: rs.m2, d: d, t: t, p: rs.p, u: rs.u, area: rs.area, v: rs.v, why: why };
    }

    companies.forEach(function (name, ci) {
      var p = rnd(), w = [], i, k;
      for (i = 0; i < 12; i++) w.push(0);
      if (p < .30) { for (i = 0; i < 12; i++) w[i] = rnd() < .72 ? ri(1, 4) : 0; w[10 + ri(0, 1)] = ri(1, 4); }                          /* steady */
      else if (p < .44) { for (i = 7; i < 12; i++) w[i] = rnd() < .7 ? ri(1, 4) : 0; w[10 + ri(0, 1)] = ri(1, 3); }                      /* started asking this month */
      else if (p < .55) { for (i = 0; i < 9; i++) w[i] = rnd() < .75 ? ri(1, 4) : 0; w[8 + ri(0, 1)] = ri(1, 3); w[10] = 0; w[11] = 0; } /* gone quiet */
      else if (p < .76) { for (i = 0; i < 6; i++) w[i] = rnd() < .5 ? ri(1, 3) : 0; w[ri(0, 5)] = ri(1, 3); }                            /* inactive */
      var total = w.reduce(function (a, b) { return a + b; }, 0), last4 = w[8] + w[9] + w[10] + w[11], last2 = w[10] + w[11];
      var shape = !total ? 'never' : !last4 ? 'inactive' : !last2 ? 'quiet' : 'active';
      var members = [], count = total ? ri(1, 3) : 0;
      for (k = 0; k < count; k++) { var m = ri(0, team.length - 1); if (members.indexOf(m) === -1) members.push(m); }
      var prods = []; for (k = 0; k < ri(1, 2); k++) { var pr = sold[ri(0, sold.length - 1)]; if (prods.indexOf(pr) === -1) prods.push(pr); }
      var mine = [];
      w.forEach(function (cnt, wi) {
        for (k = 0; k < cnt; k++) {
          var d = (11 - wi) * 7 + ri(0, 6);
          mine.push(push({ k: 'offer', c: ci, m: members[rnd() < .6 ? 0 : ri(0, members.length - 1)], d: d, t: minute(), p: prods[ri(0, prods.length - 1)], ch: rnd() < .55 ? 'post' : 'pdf' }));
        }
      });
      var meets = (shape === 'active' && rnd() < .5) ? ri(1, 3) : (shape === 'quiet' && rnd() < .25 ? 1 : (shape === 'inactive' && rnd() < .12 ? 1 : 0));
      for (k = 0; k < meets && mine.length; k++) {
        var src = mine[ri(0, mine.length - 1)], md = Math.max(0, src.d - ri(1, 5));
        push({ k: 'meeting', c: ci, m: src.m, d: md, t: minute(), p: src.p });
        if (rnd() < .62) {
          var rd = Math.max(0, md - ri(1, 6)), rs = deal('reservation', ci, src.m, rd, src.p), fate = rnd();
          if (fate < .4 && rd > 1) { var ct = deal('contract', ci, src.m, Math.max(0, rd - ri(2, 9)), src.p); ct.p = rs.p; ct.u = rs.u; ct.area = rs.area; ct.v = rs.v; ct.m2 = rs.m2; rs.end = 'contract'; }
          else if (fate < .68 && rd > 1) push(cancelRow(rs, Math.max(0, rd - ri(1, 8)), WHY[ri(0, WHY.length - 2)], minute()));
        }
      }
    });
    /* general broadcasts: an offer sent to nobody in particular */
    var HABIT = [.45, .3, .25, .55, .2, .3, .35];
    team.forEach(function (tm, m) {
      for (var d = 0; d <= SPAN; d++) if (rnd() < HABIT[m % HABIT.length]) for (var k = ri(1, 2); k > 0; k--) push({ k: 'offer', c: null, m: m, d: d, t: minute(), p: sold[ri(0, sold.length - 1)], ch: 'post' });
    });
    /* so the demo always shows the case: two of this month's open reservations are cancelled */
    events.filter(function (e) { return e.k === 'reservation' && !e.end && e.d > 3 && e.d < 27; }).slice(0, 2).forEach(function (rs, i) { push(cancelRow(rs, rs.d - 2 - i, WHY[i], minute())); });

    /* ORIENTATIONS AND WORKSHOPS (Muhanad, 2026-10-06). How a salesperson works a brokerage: an
       orientation at its office to present the project, offers in its WhatsApp group after that, and a
       workshop there when it sends many requests and brings no meeting. Each is its own row:
       { k: 'orientation' | 'workshop', c, m, m2 (who also went), d, t }.
       Drawn from a SECOND seed, after everything above, so not one earlier figure moves. The demo holds
       every case on purpose: a visit that was followed by a first request, by a company coming back, by
       a first meeting, and visits that were followed by nothing. */
    var seed2 = 20261006;
    function rnd2() { seed2 |= 0; seed2 = seed2 + 0x6D2B79F5 | 0; var t = Math.imul(seed2 ^ seed2 >>> 15, 1 | seed2); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function ri2(a, b) { return a + Math.floor(rnd2() * (b - a + 1)); }
    function visit(k, ci, m, d) { push({ k: k, c: ci, m: m, d: Math.max(0, Math.min(SPAN, d)), t: ri2(10 * 60, 17 * 60) }); }
    companies.forEach(function (name, ci) {
      var oldest = function (a, b) { return b.d - a.d; };
      var asks = events.filter(function (e) { return e.c === ci && e.k === 'offer'; }).sort(oldest);
      var meets = events.filter(function (e) { return e.c === ci && e.k === 'meeting'; }).sort(oldest);
      var i, lately = asks.filter(function (e) { return e.d < 30; }).length;
      if (!asks.length) { if (rnd2() < .22) visit('orientation', ci, ri2(0, team.length - 1), ri2(3, 40)); return; }
      if (asks[0].d < 70 && rnd2() < .75) visit('orientation', ci, asks[0].m, asks[0].d + ri2(2, 6));                  /* then it started asking */
      for (i = 1; i < asks.length; i++) if (asks[i - 1].d - asks[i].d >= 21 && rnd2() < .6) visit('orientation', ci, asks[i].m, asks[i].d + ri2(1, 4));   /* then it came back */
      if (meets.length) { if (asks.filter(function (e) { return e.d > meets[0].d; }).length >= 5 && rnd2() < .6) visit('workshop', ci, meets[0].m, meets[0].d + ri2(3, 8)); }   /* then its first meeting */
      else if (lately >= 6 && rnd2() < .25) visit('workshop', ci, asks[asks.length - 1].m, ri2(2, 12));               /* and no meeting yet */
    });

    /* Friday is the day off: nothing is sent or signed on one */
    events.forEach(function (e) { if (dateOf(e.d).getDay() === 5) e.d = e.d < SPAN ? e.d + 1 : e.d - 1; });
    events.forEach(function (e) { if (e.k === 'reservation' && e.end === 'cancel') { var c = events.filter(function (x) { return x.of === e.id; })[0]; if (c) { c.d = Math.min(c.d, e.d); e.endD = c.d; } } });
    /* today's later hours have not happened yet; and one salesperson has sent nothing today, so the page shows that case */
    var idle = Math.min(4, team.length - 1);
    events = events.filter(function (e) { return !(e.d === 0 && e.t > now) && !(e.m === idle && e.d === 0 && e.k === 'offer'); });
    /* a reservation whose contract or cancellation falls later today has not ended yet: it is still open */
    events.forEach(function (e) {
      if (e.k !== 'reservation' || !e.end) return;
      var ended = events.some(function (x) { return e.end === 'cancel' ? x.of === e.id : (x.k === 'contract' && x.c === e.c && x.u === e.u); });
      if (!ended) { delete e.end; delete e.endD; }
    });

    /* build 141: a contract carries the plan it was signed on. The demo's contracts take one of the
       plans their unit can be sold on, chosen by the unit's code and not from the seed, so not one
       earlier figure moves and a contract keeps its plan from one day to the next. */
    if (MM.contractPlan) events.forEach(function (e) {
      if (e.k !== 'contract') return;
      var list = MM.contractPlan.list(e.p), h = 0, i, code = String(e.u || ''), pl;
      for (i = 0; i < code.length; i++) h += code.charCodeAt(i);
      pl = list[h % (list.length || 1)];
      if (pl) { e.pl = pl.id; e.pd = pl.down; e.py = pl.years; }
    });

    /* ---- what was recorded on this phone, kept across visits -------- */
    var book;
    function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function fromIso(s) { var p = String(s).split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
    function readStore() { try { var a = JSON.parse(root.localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function writeStore(a) { try { root.localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* this visit only */ } }
    var stored = readStore();
    function codeAt(code) { for (var i = 0; i < team.length; i++) if (team[i].code === code) return i; return -1; }
    function apply(r) {
      var date = fromIso(r.date); if (!date) return null;
      var d = Math.max(0, Math.min(SPAN, agoOf(date)));
      if (r.k === 'cancel') {
        var rs = events.filter(function (e) { return e.id === r.of && e.k === 'reservation' && !e.end; })[0];
        if (!rs) return null;
        var ce = cancelRow(rs, Math.min(d, rs.d), r.why, r.t); ce.id = r.id; ce.mine = true; rs.endD = ce.d;
        events.push(ce); return ce;
      }
      var c = companies.indexOf(r.c), m = codeAt(r.m);
      if (c === -1 || m === -1) return null;
      var e = { id: r.id, mine: true, k: r.k, c: c, m: m, d: d, t: r.t, p: r.p };
      var m2 = codeAt(r.m2);
      if (r.made) e.made = r.made;                                       /* the day it was entered, which is not always its date */
      if (r.k === 'reservation' || r.k === 'contract') { e.u = r.u; e.area = r.area || null; e.v = r.v; }
      if (r.k === 'contract' && r.pl) { e.pl = r.pl; e.pd = r.pd; e.py = r.py; }   /* build 141: the plan it was signed on */
      if (r.k === 'meeting' && typeof r.on === 'boolean') e.on = r.on;              /* build 145: online or in person */
      if (r.nm) { e.nm = r.nm; if (r.note) e.note = r.note; }                       /* build 145: why there was no meeting */
      if (r.k !== 'meeting' && m2 !== -1 && m2 !== m) e.m2 = m2;       /* a deal split with, or a visit made with */
      /* build 121: a contract entered FROM a reservation closes it; the reservation is kept, marked */
      if (r.k === 'contract' && r.of) {
        var from = events.filter(function (x) { return x.id === r.of && x.k === 'reservation' && !x.end; })[0];
        if (from) { from.end = 'contract'; e.of = from.id; }
      }
      events.push(e); return e;
    }
    /* TAKING AN ENTRY BACK (build 121). Only what was entered on this phone, and only on the day it was
       entered: after that the record stands, and correcting it is the manager's. A reservation that has
       since been signed or cancelled is not taken back from under what followed it. */
    function removable(e) { return !!(e && e.mine && e.made === iso(today) && !(e.k === 'reservation' && e.end)); }
    function remove(id) {
      var e = events.filter(function (x) { return x.id === id; })[0];
      if (!removable(e)) return false;
      if (e.k === 'contract' && e.of) events.forEach(function (x) { if (x.id === e.of) { delete x.end; delete x.endD; } });
      events.splice(events.indexOf(e), 1);
      stored = stored.filter(function (r) { return r.id !== id; });
      writeStore(stored);
      return true;
    }
    stored.forEach(apply);

    /* REMOVING AN ENTRY WITH A REASON (build 136; Muhanad, 2026-10-10). On the real app this is the store's
       rule (mm_remove) and the reason is kept in the history for the admin, the director and the CCO.
       The demo book only stands in for it so the screen can be shown: the entry goes from this phone's
       copy, a contract is refused the way the store refuses a manager, and nothing is kept of the reason. */
    function readGone() { try { var a = JSON.parse(root.localStorage.getItem(GONE) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    var goneIds = readGone();
    function reopen() {
      events.forEach(function (e) {
        if (e.k !== 'reservation' || !e.end) return;
        var ended = events.some(function (x) { return e.end === 'cancel' ? x.of === e.id : (x.k === 'contract' && (x.of === e.id || (x.c === e.c && x.u === e.u))); });
        if (!ended) { delete e.end; delete e.endD; }
      });
    }
    if (goneIds.length) { events = events.filter(function (e) { return goneIds.indexOf(e.id) === -1; }); reopen(); }
    function removeWhy(id, reason) {
      var e = events.filter(function (x) { return x.id === id; })[0];
      if (!e) return Promise.reject(new Error('MM_NO_SUCH_ENTRY'));
      if (String(reason || '').replace(/\s+/g, ' ').trim().length < 3) return Promise.reject(new Error('MM_NO_REASON'));
      if (e.k === 'contract') return Promise.reject(new Error('MM_ADMIN_ONLY'));   /* build 38: an offer is undone like any entry */
      if (e.k === 'reservation' && e.end) return Promise.reject(new Error('MM_RESERVATION_NOT_OPEN'));
      events.splice(events.indexOf(e), 1);
      reopen();
      if (e.mine) { stored = stored.filter(function (r) { return r.id !== id; }); writeStore(stored); }
      else { goneIds.push(id); try { root.localStorage.setItem(GONE, JSON.stringify(goneIds)); } catch (x) { /* this visit only */ } }
      return Promise.resolve(true);
    }

    var kept = 0;                                    /* never the list's length: an entry can be taken back, and an id must not come round again */
    function keep(r) { r.id = 'r' + Date.now() + '-' + (kept++); var e = apply(r); if (e) { stored.push(r); writeStore(stored); } return e; }
    book = {
      demo: true, span: SPAN, today: today, now: now,
      manager: T.manager, team: team, companies: companies, products: PRODUCTS, projects: projectList(), projectName: projectName, why: WHY,
      events: function () { return events; },
      dateOf: dateOf, agoOf: agoOf, iso: iso, fromIso: fromIso,
      unit: function (code) { return byCode[String(code || '').trim().toUpperCase()] || null; },
      /* is this unit for sale today? a code the sheet does not hold is not (fail closed) */
      available: function (code) { return !!free[String(code || '').trim().toUpperCase()]; },
      productOf: productOf,
      recorded: function () { return stored.length; },
      /* r: { k, c: company index, m: salesperson index, m2, date: Date, p, u, v; on a contract pl, pd, py } */
      add: function (r) {
        var u = r.u ? book.unit(r.u) : null, d = agoOf(r.date);
        /* build 145: "Yes, we met" keeps the meeting too, under the entry's sales agent, a minute before it on one day */
        if (r.met) { var md = agoOf(r.met.date); keep({ k: 'meeting', c: companies[r.c], m: team[r.m].code, m2: null, date: iso(r.met.date), t: md === 0 ? Math.max(0, now - 1) : 12 * 60, p: u ? productOf(u) : r.p, made: iso(today), on: !!r.met.on }); }
        return keep({ k: r.k, c: companies[r.c], m: team[r.m].code, m2: r.m2 == null ? null : team[r.m2].code, date: iso(r.date), t: d === 0 ? now : 12 * 60,
          p: u ? productOf(u) : r.p, u: r.u || null, area: u ? u.area : null, v: r.v || 0, of: r.of || null, made: iso(today),
          pl: r.k === 'contract' ? r.pl || null : null, pd: r.k === 'contract' && r.pl ? r.pd : null, py: r.k === 'contract' && r.pl ? r.py : null,
          on: r.k === 'meeting' && typeof r.on === 'boolean' ? r.on : null, nm: r.nm || null, note: r.nm && r.note ? r.note : null });
      },
      remove: remove, removable: removable, removeWhy: removeWhy,
      cancel: function (id, date, why) { return keep({ k: 'cancel', of: id, date: iso(date), t: agoOf(date) === 0 ? now : 12 * 60, why: why }); },
      reset: function () { try { root.localStorage.removeItem(KEY); root.localStorage.removeItem(GONE); } catch (e) { /* nothing to clear */ } }
    };
    return book;
  }

  /* ---- THE REAL STORE (build 127) ---------------------------------------------------------------
     The same book, read from the database instead of drawn from a seed. Nothing here is invented:
     a person who has done nothing yet has a page of zeros.

     WHAT A PERSON IS HANDED is the database's decision, not this file's (sql/02_functions.sql,
     mm_can_see): a sales agent gets the rows that carry his name and nothing else. So `events()` is
     his own rows, plus, for "what followed my visit", the day and kind of his team's requests and
     meetings at the companies he visited (mm_team_followups: no name, no unit, no price). Those
     carry m = -1, so no figure of his counts them.

     WRITING goes through the database's own functions, which refuse what must be refused; `add` and
     `remove` therefore answer with a PROMISE here, and reject with the store's code (MM_...) or
     'offline'. The page has the words.

     A SALES MANAGER'S BOOK (build 135, Team Pulse on the store). The database hands a manager the
     rows of the people in the team he leads, his own, and a deal or a visit one of them shared with
     another team (mm_can_see). So nothing here chooses rows: it only says who is who.
       team   the names a row can carry, in this order:
                [0, own)       the sales agents he leads TODAY: the dial, "nothing sent yet", every count
                [own, mine)    himself (he sells too), then an agent of his team since switched off: a
                               row of theirs is his team's, and the page lists them only when one exists
                [mine, mates)  the sales agents of the other teams, for "split the deal with"
                after that     anyone else a row names
       me     his own place in `team`; leads = how many teams he leads (0: the admin has not set him yet)
       companies  the listed companies, plus any other company a row of HIS TEAM stands on (switched off
                  since, or waiting for the admin). A company waiting because ANOTHER team proposed it
                  is left out: its name alone would say that team is working with it.
       add    carries `p_for`: a manager records for anyone in his team (the database checks that he
              leads that person); cancel is his alone and goes through mm_cancel. */
  function buildStore(inv, got, session) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var clock = new Date(), now = clock.getHours() * 60 + clock.getMinutes();
    function dateOf(ago) { var d = new Date(today); d.setDate(d.getDate() - ago); return d; }
    function agoOf(date) { return Math.round((today - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 864e5); }
    function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function fromIso(s) { var p = String(s).split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }

    var byCode = {}, free = {};
    inv.all.forEach(function (u) { byCode[String(u.code).toUpperCase()] = u; });
    inv.units.forEach(function (u) { free[String(u.code).toUpperCase()] = true; });

    var people = {}, me = null;
    got.people.forEach(function (p) { people[p.id] = p; if (p.id === session.id) me = p; });
    if (!me) throw new Error('This account is not in the store.');
    var card = function (p) { return { id: p.id, name: p.name, title: p.title || '', code: p.staff_code || '' }; };
    /* the people he can name on an entry ("also went", "split the deal with"): the sales agents of his
       own team first (`own` of them, himself among them), then the sales agents of the other teams,
       because a deal can be shared across teams and then shows to both managers. After `mates` comes
       anyone else a row of his names (a colleague since switched off). */
    var byName = function (a, b) { return a.name.localeCompare(b.name); };
    /* build 135: anyone who is not a sales agent reads this book as the one who LEADS (a sales manager) */
    var lead = me.role !== 'sales', led = {}, leads = 0, team, own, mineN;
    /* build 198: above the managers. A director leads the teams the admin set him over; the CCO every
       team. Both read everything the store hands them (mm_can_see decides), and record nothing. */
    var above = me.role === 'director' || me.role === 'cco';
    /* build 220: THE ADMIN READS THIS BOOK AS THE MANAGER OF THE TEAMS SHE CHOSE (got.scope: every team, one director's, or
       one): the same sales agents, the same rows, the same rules, so her figures are the manager's own. She records
       nothing here: her corrections are js/admin-entry.js. */
    var adm = me.role === 'admin' && got.scope ? got.scope : null;
    /* ELIWAH 13 Dec 2026 (his word: the CCO sees every team "and of course can filter"): a director or the CCO who chose
       one team reads that team as its manager does, with the admin's own rule for whose rows those are (sc). His own
       offers, still to hand over, stay with him whatever is chosen. */
    var sc = adm || (above && got.scope && got.scope.teams ? got.scope : null);   /* whose entries these are, when a team was chosen */
    var mineTeam = function (x) { return me.role === 'cco' || x.manager_id === me.id || x.director_id === me.id; };
    (got.teams || []).forEach(function (x) { if (lead && (adm ? (!adm.teams || adm.teams.indexOf(x.id) !== -1) : mineTeam(x) && (!sc || sc.teams.indexOf(x.id) !== -1))) { led[x.id] = x; leads++; } });
    var allLed = (got.teams || []).filter(function (x) { return above && mineTeam(x); });
    /* ELIWAH: a team with no manager was only a place to wait (the first days, before the teams were named). Its entries belong
       to the team of the manager the store gives them. */
    var teamOf0 = {}, bossOf = {}; (got.teams || []).forEach(function (x) { teamOf0[x.id] = x; if (x.manager_id) bossOf[x.manager_id] = x.id; });
    var dayTeam = function (tm, mg) { return tm && mg && teamOf0[tm] && !teamOf0[tm].manager_id && bossOf[mg] ? bossOf[mg] : tm; };
    /* BUILD 47, A SALES AGENT CHANGES TEAM (Muhanad, 29 Dec 2026). Until 242 an entry followed its agent: the new manager was
       handed the past and the old one lost it. Now an entry stays where it was made. The store writes the team and the manager
       of the day on every one (team_id, manager_id), and a row this page was handed is one of three:
         counted   made in a team he leads, or under him, or in his own name: in every figure, as before
         before    made by one of HIS agents of today, before that agent came to him: read, marked, in no figure (B.pre)
         neither   not shown (the admin's page reads every row and chooses a team)
       SPLIT: the store says the manager of the day. On one that does not yet, the rule is the old one: a row follows its person.
       The CCO, and the admin looking at every team, count everything. */
    var SPLIT = lead && (!!got.kept || got.events.some(function (r) { return r.manager_id !== undefined; }));
    var every = (me.role === 'cco' && !sc) || (!!adm && !adm.teams), mgrs = {}, pre = [], prePast = [], keptNow = got.kept || null;
    Object.keys(led).forEach(function (k) { if (led[k].manager_id) mgrs[led[k].manager_id] = 1; });
    if (me.role === 'sales_manager') mgrs[me.id] = 1;
    var his = function (id) { var p = id && people[id]; return !!p && (!!led[p.team_id] || !!mgrs[id] || id === me.id); };
    var counted = function (a, b, tm, mg, tm2, mg2) {
      if (!lead || every) return true;
      if (!SPLIT) return !sc || !sc.teams || his(a) || his(b);
      return !!led[dayTeam(tm, mg)] || !!led[dayTeam(tm2, mg2)] || !!mgrs[mg] || !!mgrs[mg2] || !!mgrs[a] || !!mgrs[b] || a === me.id || b === me.id;
    };
    var countedRow = function (r) { return counted(r.person_id, r.person2_id, r.team_id, r.manager_id, r.team2_id, r.manager2_id); };
    var countedSum = function (g) { return counted(g.p, g.p2, g.t, g.m, g.t2, g.m2); };
    if (lead && !every && (SPLIT || sc)) (function () {
      var all = got.events, old = got.past || [];
      if (SPLIT) { pre = all.filter(function (r) { return !countedRow(r) && (his(r.person_id) || his(r.person2_id)); }); prePast = old.filter(function (g) { return !countedSum(g) && (his(g.p) || his(g.p2)); }); }
      got = Object.assign({}, got, { events: all.filter(countedRow), past: old.filter(countedSum) });
    }());
    /* the sales agents who did some of it and have since moved to a team that is not his: named after his own people, and
       marked (left), so their work stays in the figures of its days and they are in no list of today's team */
    var movedOn = {};
    if (SPLIT && !every) {
      var seen = function (p, tm, mg) { var x = p && people[p]; if (x && x.role === 'sales' && !led[x.team_id] && p !== me.id && (led[dayTeam(tm, mg)] || mgrs[mg])) movedOn[p] = 1; };
      got.events.forEach(function (r) { seen(r.person_id, r.team_id, r.manager_id); seen(r.person2_id, r.team2_id, r.manager2_id); });
      (got.past || []).forEach(function (g) { seen(g.p, g.t, g.m); seen(g.p2, g.t2, g.m2); });
    }
    if (lead) {
      /* the people he leads: the sales agents of his teams; for a director and the CCO, their managers too */
      var agent = function (p) { return p.id !== me.id && !!p.team_id && p.role === 'sales'; };
      var gone = function (p) { var c = card(p); c.off = true; return c; };
      team = got.people.filter(function (p) { return agent(p) && p.active && led[p.team_id]; }).sort(byName).map(card);
      own = team.length;
      team.push(card(me));
      team = team.concat(got.people.filter(function (p) { return agent(p) && !p.active && led[p.team_id]; }).sort(byName).map(gone));
      /* build 220: for the admin a manager is listed after the sales agents, when a counted row carries their name */
      /* ROUND 1 (24 Dec 2026): never a manager, for the CCO and the CEO either: their week asked each manager for broadcasts
         a manager may not send. They are listed after the sales agents, by name, as on the admin's page. */
      if (adm || above) team = team.concat(got.people.filter(function (p) { return p.role === 'sales_manager' && p.active && Object.keys(led).some(function (k) { return led[k].manager_id === p.id; }); }).sort(byName).map(function (p) { var c = card(p); c.mgr = true; return c; }));
      team = team.concat(got.people.filter(function (p) { return movedOn[p.id]; }).sort(byName).map(function (p) { var c = card(p); c.left = true; return c; }));
      mineN = team.length;
      team = team.concat(got.people.filter(function (p) { return agent(p) && p.active && !led[p.team_id] && !movedOn[p.id]; }).sort(byName).map(card));
    } else {
      team = got.people.filter(function (p) { return p.id === me.id || (me.team_id && p.team_id === me.team_id && p.role === 'sales' && p.active); }).sort(byName).map(card);
      own = team.length;
      team = team.concat(got.people.filter(function (p) { return p.id !== me.id && p.role === 'sales' && p.active && p.team_id && p.team_id !== me.team_id; }).sort(byName).map(card));
    }
    var mates = team.length, at = {};
    team.forEach(function (p, i) { at[p.id] = i; });
    function place(id) {
      if (!id) return undefined;
      if (at[id] === undefined) { at[id] = team.length; team.push(people[id] ? card(people[id]) : { id: id, name: '—', title: '', code: '' }); }
      return at[id];
    }
    var manager;
    if (lead) {
      /* the page is his own. Who he reports to is the director the admin set on his team, when there is one. */
      var over = above ? null : Object.keys(led).map(function (k) { return led[k]; }).filter(function (x) { return x.director_id && x.director_id !== me.id && people[x.director_id]; })[0];
      manager = { name: me.name, title: adm ? 'Admin' : me.title || (me.role === 'cco' ? 'CCO' : me.role === 'director' ? 'Sales Director' : 'Sales Manager'), code: me.staff_code || '' };
      if (over) { manager.reportsTo = people[over.director_id].name; manager.reportsTitle = people[over.director_id].title || 'Sales Director'; }
      /* a director reports to the CCO */
      var cco = me.role === 'director' ? got.people.filter(function (p) { return p.role === 'cco' && p.active; })[0] : null;
      if (cco) { manager.reportsTo = cco.name; manager.reportsTitle = cco.title || 'CCO'; }
    } else {
      var mine = (got.teams || []).filter(function (x) { return x.id === me.team_id; })[0];
      var boss = mine && mine.manager_id && people[mine.manager_id];
      manager = boss ? { name: boss.name, title: boss.title || 'Sales Manager', code: boss.staff_code || '' } : null;
    }

    /* every company a row can stand on: listed, switched off, or waiting for the admin. A spelling the
       admin moved onto another company holds no rows, and is left out. The list is every company switched
       on (the ones that never asked are on it); one that is not is kept only when a row this page was
       handed stands on it. Build 222: the same on a sales agent's page, which until 221 counted every
       switched-off name too, in "of N" and under "Never asked" (877 on a day 858 were on). */
    var companies = [], ids = [], open = [], waits = [], cAt = {}, used = {};
    got.events.forEach(function (r) { if (r.company_id) used[r.company_id] = 1; });
    (got.past || []).concat(prePast).forEach(function (g) { if (g.c) used[g.c] = 1; });
    pre.forEach(function (r) { if (r.company_id) used[r.company_id] = 1; });
    got.companies.filter(function (c) { return !c.merged_into && (c.active || used[c.id]); }).forEach(function (c, i) { companies.push(c.name); ids.push(c.id); open.push(!!c.active); waits.push(!!c.pending); cAt[c.id] = i; });
    /* WHO SERVES A COMPANY (build 149). A company the admin gave to some sales agents takes entries for
       them only (the store refuses anyone else: MM_NOT_THEIR_COMPANY). A sales agent's form offers it
       only when it is his; a manager's, when it is given to one of his team (the store then checks the
       sales agent he records for). What reaches the page is already cut by the store's rules: a sales
       agent reads his own lines only, a manager those of the people he leads.
       asks: a sales agent's own requests to serve a company given to others: waiting | blocked. */
    var given = {}, serve = {}, asks = {};
    (got.given || []).forEach(function (x) { given[x.id] = 1; });
    (got.agents || []).forEach(function (x) { serve[x.company_id] = 1; });
    (got.asks || []).forEach(function (x) { if (x.person_id === me.id && x.status !== 'allowed') asks[x.company_id] = x.status; });

    /* A moment the store gives (with its time zone) as the day and minute IN CAIRO, which is how every
       row's own day and minute are kept. Nothing when the browser cannot say: the page then leaves the
       time out, never shows a wrong one. */
    /* build 138: the clock that reads Cairo time is made ONCE. It was made afresh for every row (since
       build 136 every row of a manager's asks for the moment it was entered), and making it is the slow
       part: 20,000 rows spent over a second on it on a laptop, several on a phone. */
    var cairoClock = null;
    function cairo(stamp) {
      try {
        var at = new Date(stamp);
        if (isNaN(at)) return null;
        var p = {};
        cairoClock = cairoClock || new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
        cairoClock.formatToParts(at).forEach(function (x) { p[x.type] = x.value; });
        var h = Number(p.hour) % 24, m = Number(p.minute);
        if (!p.year || isNaN(h) || isNaN(m)) return null;
        return { day: p.year + '-' + p.month + '-' + p.day, min: h * 60 + m };
      } catch (x) { return null; }
    }
    function row(r) {
      var d = fromIso(r.on_date), e;
      if (!d || (r.company_id && cAt[r.company_id] === undefined)) return null;
      e = { id: r.id, k: r.kind, c: r.company_id ? cAt[r.company_id] : null, m: place(r.person_id), d: Math.max(0, agoOf(d)), t: r.at_min || 0, p: r.product || null };
      if (r.person2_id) e.m2 = place(r.person2_id);
      if (lead && r.manager_id !== undefined) { e.tm = dayTeam(r.team_id, r.manager_id); e.tm2 = dayTeam(r.team2_id, r.manager2_id); e.boss = r.manager_id; }   /* build 47: the team and the manager of its day */
      if (r.channel) e.ch = r.channel;
      /* ELIWAH 13 Dec 2026 (db/apply-11.js): an offer to a DIRECT CLIENT is its own kind, never a broadcast; `cl` = the
         client's name and CRM ID. `mg` = an offer sent raised by a margin, `lv` = the list price it was raised from. */
      if (r.kind === 'offer' && r.client_name) { e.k = 'direct'; e.cl = { name: r.client_name, crm: r.client_crm || '' }; }
      if (r.margin) { e.mg = Number(r.margin); if (r.list_value) e.lv = Number(r.list_value); }
      /* build 129: a general broadcast is ONE row however many times it was sent; `n` is how many.
         build 134: so is a special request sent again within ten minutes, and the row says HOW its sends
         went (Muhanad: "showing one pdf one post and the time"):
           np, nq  how many went as an offer PDF, how many as a WhatsApp post; left out when the store does
                   not know (a row sent more than once before the store kept it)
           lc, lt  how it LAST went, and the minute of that day; `ch` and `t` are how and when it FIRST went */
      if (r.kind === 'offer' && Number(r.rounds) >= 1) {
        e.n = Number(r.rounds);
        if (e.n === 1 && r.channel) { e.np = r.channel === 'pdf' ? 1 : 0; e.nq = r.channel === 'post' ? 1 : 0; }
        else if (typeof r.sent_pdf === 'number' && typeof r.sent_post === 'number' && r.sent_pdf + r.sent_post === e.n) { e.np = r.sent_pdf; e.nq = r.sent_post; }
        if (e.n > 1 && r.last_channel) e.lc = r.last_channel;
        if (e.n > 1 && r.last_sent) { var last = cairo(r.last_sent); if (last && last.day === r.on_date) e.lt = last.min; }
      }
      /* ELIWAH build 19: the project the entry is about ('moray' = the store's default, said nothing) */
      if (r.project && r.project !== 'moray') e.pj = r.project;
      if (r.unit_code) { e.u = r.unit_code; e.area = r.area === null ? null : Number(r.area); }
      /* ELIWAH 12 Dec 2026: several units offered as one are saved with no single unit (js/offer.js sent()),
         and My activity / Team Pulse showed only "Offices". The offer key holds every code: show them all. */
      else if (r.kind === 'offer' && r.offer_key) {
        var codes = String(r.offer_key).split('+').map(function (k) { return k.split(':')[0]; }).filter(Boolean);
        if (codes.length) e.u = codes.join(', ');
      }
      if (r.value !== null && r.value !== undefined) e.v = Number(r.value);
      if (r.why) e.why = r.why;
      if (r.of_id) e.of = r.of_id;
      if (r.ended) { e.end = r.ended; if (r.ended_on && fromIso(r.ended_on)) e.endD = Math.max(0, agoOf(fromIso(r.ended_on))); }
      /* build 141: the plan a contract was signed on. A contract recorded before that has none. */
      if (r.kind === 'contract' && r.plan) { e.pl = r.plan; e.pd = Number(r.plan_down); e.py = Number(r.plan_years); }
      /* build 145, the meeting behind a reservation: a meeting says whether it was online (`on`; left out on
         one saved before, which said nothing); a reservation or a contract with no meeting says why (`nm`),
         with the sales agent's note */
      if (r.kind === 'meeting' && typeof r.online === 'boolean') e.on = r.online;
      if (r.no_meeting) { e.nm = r.no_meeting; if (r.note) e.note = r.note; }
      /* build 217: what the admin corrected on this row since */
      if (r.corrected && r.corrected.length) e.corr = r.corrected;
      /* the first month: what was said to have come of an offer, when it was neither a meeting nor a reservation: 'talking' or
         'nothing' (the store's mm_answer), and how many days ago it was said */
      if (r.kind === 'offer' && r.came) { var said = r.came_at ? cairo(r.came_at) : null; e.came = r.came; e.cameD = said ? Math.max(0, agoOf(fromIso(said.day))) : e.d; }
      if (r.kind === 'offer' && Array.isArray(r.came_notes) && r.came_notes.length) e.notes = r.came_notes.map(function (x) { var w = x.at ? cairo(x.at) : null; return { t: String(x.t || ''), d: w ? Math.max(0, agoOf(fromIso(w.day))) : e.d }; });
      e.made = r.made_on;
      e.mine = r.created_by === me.id;
      /* build 140, AN OFFER A SALES MANAGER SENT HIMSELF (Muhanad, 2026-10-10). It is saved in the manager's
         own name and WAITS (`wait`): it counts on the company's page and in no team figure. He then hands
         it to the sales agent it was for; from then the row carries that agent's name and still says who
         sent it (`ho`: sent by someone else, on his behalf). A sales agent only ever sees the second. */
      if (r.kind === 'offer' && r.created_by && r.created_by !== r.person_id) e.ho = true;
      if (lead && r.kind === 'offer' && ownToHand(r.person_id)) e.wait = true;
      /* build 136: who entered it and when, for the sheet an entry opens to. Only where someone leads:
         a sales agent's own page does not name who entered a row, and his list of names stays as it was. */
      if (lead) { e.by = place(r.created_by); var made = r.created_at ? cairo(r.created_at) : null; if (made) e.at = made; }
      return e;
    }
    /* an offer that stands in a leader's own name waits for its sales agent: his own, and on a page above him theirs too */
    function ownToHand(id) { return id === me.id || ((adm || above) && /^(sales_manager|director|cco)$/.test((people[id] || {}).role)); }
    var events = got.events.map(row).filter(Boolean);
    /* WHAT IS OLDER THAN THESE ENTRIES, company by company (the store's mm_older: c company, p and p2 the people, f first day,
       n requests, q and l the first and the last of them, s the furthest step, v the last visit) */
    var past = {}, firstAgo = 0, here = {}, early = {};   /* early: who sent an offer before the entries on this page */
    got.events.concat(pre).forEach(function (r) { here[r.id] = 1; });
    var before = pre.map(row).filter(Boolean);
    function newOnes(rows) {
      return rows.filter(function (r) {
        if (here[r.id]) return false;
        if (!countedRow(r)) { if (SPLIT && (his(r.person_id) || his(r.person2_id))) { here[r.id] = 1; var b = row(r); if (b) before.push(b); } return false; }
        here[r.id] = 1; return true;
      }).map(row).filter(Boolean);
    }
    /* a row the store has just saved: on this page's figures, or among those from before (a contract stands where its reservation was made) */
    function put(e, saved) { (countedRow(saved) ? events : before).push(e); }
    var agoIso = function (s) { var d = s ? fromIso(s) : null; return d ? Math.max(0, agoOf(d)) : null; };
    (got.past || []).forEach(function (g) {
      firstAgo = Math.max(firstAgo, agoIso(g.f) || 0);
      if ((g.s || 0) >= 1) early[g.p] = 1;
      var i = g.c ? cAt[g.c] : undefined, b, m; if (i === undefined) return;
      b = past[i] || (past[i] = { n: 0, last: null, first: null, step: 0, visit: null, who: {} });
      b.step = Math.max(b.step, g.s || 0);
      if (g.v && (b.visit === null || agoIso(g.v) < b.visit)) b.visit = agoIso(g.v);
      if (!g.n) return;
      b.n += g.n; b.last = b.last === null ? agoIso(g.l) : Math.min(b.last, agoIso(g.l)); b.first = Math.max(b.first === null ? 0 : b.first, agoIso(g.q));
      if (!(lead && ownToHand(g.p))) { m = place(g.p); b.who[m] = (b.who[m] || 0) + g.n; }
    });
    /* ELIWAH 13 Dec 2026: a direct client's offer is its own list (B.directs), never in the entries every older list reads
       (those assume a company on every entry that is not an offer) */
    var directs = events.filter(function (e) { return e.k === 'direct'; });
    events = events.filter(function (e) { return e.k !== 'direct'; });
    var follow = (got.follow || []).map(function (f, i) {
      var d = fromIso(f.on_date);
      return d && cAt[f.company_id] !== undefined ? { id: 'f' + i, k: f.kind, c: cAt[f.company_id], m: -1, d: Math.max(0, agoOf(d)), t: 0 } : null;
    }).filter(Boolean);

    /* THE FIRST MONTH (24 Dec 2026). servedBy: which of the sales agents he leads serve a company given to some. monthTeams: the
       teams of the one above the managers (the CCO, a director) while he looks at all of them; null for a manager. */
    var servedBy = {};
    (got.agents || []).forEach(function (x) { var c = cAt[x.company_id], m = at[x.person_id]; if (lead && c !== undefined && m !== undefined && m < own) (servedBy[c] || (servedBy[c] = [])).push(m); });
    var monthTeams = !above || sc ? null : (got.teams || []).filter(function (x) { return !!led[x.id] && team.slice(0, own).some(function (p) { return (people[p.id] || {}).team_id === x.id; }); })
      .map(function (x) { return { id: x.id, name: (people[x.manager_id] || {}).name || x.name }; });
    if (monthTeams && monthTeams.length < 2) monthTeams = null;
    function refusal(x) { var m = /MM_[A-Z_]+/.exec(String((x && x.body && x.body.message) || '')); return new Error(m ? m[0] : 'MM_FAILED'); }
    function rpc(fn, body) {
      return MM.auth.call('/rest/v1/rpc/' + fn, { method: 'POST', body: body }).then(function (x) {
        if (x.status !== 200) throw refusal(x);
        return x.body;
      }, function (e) { throw new Error(e && e.message === 'out' ? 'MM_NOT_SIGNED_IN' : 'offline'); });
    }
    function removable(e) { return !!(e && e.mine && e.k !== 'offer' && e.made === iso(today) && !(e.k === 'reservation' && e.end)); }

    /* ELIWAH 13 Dec 2026, his word: "the manager should have a way to know the new companies that have been added by the
       sales in his team, because this is one of the positive activities that shows that the sales is opening new
       brokerage channels". Every company a sales agent sent to the admin (mm_propose_company keeps who), in the last
       twelve weeks: his own on his page, his team's on the manager's. state: waiting (the admin has not ruled),
       approved (on the list), joined (it was a listed company spelled differently: into = that company), off. */
    var byId = {}; got.companies.forEach(function (c) { byId[c.id] = c; });
    var opened = got.companies.filter(function (c) {
      var p = c.proposed_by && people[c.proposed_by];
      if (!p || !c.created_at) return false;
      return lead ? (p.id === me.id || !!led[p.team_id]) : p.id === me.id;
    }).map(function (c) {
      var when = cairo(c.created_at), d = when ? fromIso(when.day) : null;
      if (!d) return null;
      var ago = agoOf(d), into = c.merged_into && byId[c.merged_into];
      return { name: c.name, m: place(c.proposed_by), d: Math.max(0, ago), c: cAt[c.id],
        state: c.merged_into ? 'joined' : c.pending ? 'waiting' : c.active ? 'approved' : 'off', into: into ? into.name : '' };
    }).filter(Boolean).sort(function (a, b) { return a.d - b.d || a.name.localeCompare(b.name); });

    return {
      opened: opened, directs: directs,
      demo: false, live: true, today: today, now: now,
      /* span: how far back the entries on this page go. first: the first entry there is. past: what a company did before them. */
      span: (got.past || []).length ? SPAN : events.concat(follow).reduce(function (m, e) { return Math.max(m, e.d); }, SPAN), first: firstAgo,
      past: function (i) { return past[i] || null; },
      /* build 47. pre: the entries his agents made before they came to him. leftOn: the day an agent who left him did so (days
         ago; null when the store does not say). nowWith: who has a company now: the agents' places in the list, [] when it is
         open to everyone, null when the store does not say */
      pre: function () { return before; }, prePast: function (i) { return prePast.filter(function (g) { return g.c === ids[i]; }).reduce(function (a, g) { return a + (g.n || 0); }, 0); },
      leftOn: function (i) { var d = keptNow && keptNow.left && team[i] ? keptNow.left[team[i].id] : null; d = d ? fromIso(d) : null; return d ? Math.max(0, agoOf(d)) : null; },
      nowWith: function (i) { var l = keptNow && keptNow.now ? keptNow.now[ids[i]] : null; return l ? l.map(place) : given[ids[i]] || !keptNow ? null : []; },
      nameOf: function (id) { return id && people[id] ? people[id].name : null; },
      /* reads the entries before them, once; from then on every figure is made of all of them */
      older: !(got.past || []).length || !got.more ? undefined : function () {
        var self = this;
        return got.more().then(function (rows) {
          var add = newOnes(rows);
          directs = add.filter(function (e) { return e.k === 'direct'; }).concat(directs); self.directs = directs;
          events = add.filter(function (e) { return e.k !== 'direct'; }).concat(events);
          past = {}; self.older = self.olderOf = undefined; self.span = Math.max(SPAN, firstAgo);
        });
      },
      /* the same for one company, when its page or its file is opened */
      olderOf: !(got.past || []).length || !got.more ? undefined : function (i) {
        var self = this;
        return got.more(ids[i]).then(function (rows) {
          var add = newOnes(rows);
          directs = add.filter(function (e) { return e.k === 'direct'; }).concat(directs); self.directs = directs;
          events = add.filter(function (e) { return e.k !== 'direct'; }).concat(events);
          delete past[i];
        });
      },
      me: at[me.id], mates: mates, own: own, mine: mineN, leads: lead ? leads : undefined,
      /* build 198: the CCO is handed every team; his page says so instead of "your team only" */
      everyTeam: me.role === 'cco' && !sc,
      /* ELIWAH 13 Dec 2026: the teams a director or the CCO can choose between, and the one chosen (null: all of them) */
      teams: above ? allLed.map(function (x) { var m = x.manager_id && people[x.manager_id]; return { id: x.id, name: x.name, manager: m ? m.name : '' }; })
        .sort(function (a, b) { return (!a.manager - !b.manager) || (/test/i.test(a.name) - /test/i.test(b.name)) || a.name.localeCompare(b.name); }) : undefined,
      chosen: above && sc ? sc.teams[0] : null,
      /* a sales agent (an offer is handed to a sales agent only; the store: mm_hand_over) */
      agentAt: function (i) { var p = team[i] && people[team[i].id]; return !!p && p.role === 'sales'; },
      /* build 220: for the admin: the store's own number of a company, and the last request older than the twelve weeks */
      keyOf: function (i) { return ids[i]; }, atOf: function (id) { return cAt[id]; }, personKey: function (i) { return team[i] ? team[i].id : null; },
      manyTeams: !!adm ? !(adm.teams && adm.teams.length === 1) : above && !sc && leads > 1,
      teamAt: function (e) { return e.tm || this.teamOf(e.m); }, teamOf: function (i) { var p = team[i] && people[team[i].id], k; if (!p) return null; if (p.team_id) return p.team_id; k = (got.teams || []).filter(function (x) { return x.manager_id === p.id; })[0]; return k ? k.id : null; },
      manager: manager, team: team, companies: companies, products: PRODUCTS, projects: projectList(), projectName: projectName, why: WHY,
      events: function () { return events.concat(follow); },
      dateOf: dateOf, agoOf: agoOf, iso: iso, fromIso: fromIso,
      unit: function (code) { return byCode[String(code || '').trim().toUpperCase()] || null; },
      available: function (code) { return !!free[String(code || '').trim().toUpperCase()]; },
      /* a company the admin switched off keeps its history and is not offered for a new entry */
      pickable: function (i) { return !!open[i] && (!given[ids[i]] || !!serve[ids[i]]); },
      /* build 149: his request to serve a company the admin gave to others: 'waiting' | 'blocked' | null */
      asked: function (i) { return asks[ids[i]] || null; },
      /* proposed by an agent, not yet ruled on by the admin */
      waiting: function (i) { return !!waits[i]; },
      productOf: productOf,
      recorded: function () { return 0; },
      /* build 198: a director and the CCO record nothing and cancel nothing (the store refuses them:
         mm_record, mm_cancel); the page offers no plus where `add` is missing */
      add: above || adm ? undefined : function (r) {
        var u = r.u ? byCode[String(r.u).toUpperCase()] : null;
        var body = {
          p_kind: r.k, p_company: ids[r.c] || null, p_date: iso(r.date),
          p_product: u ? productOf(u) : (r.p || null), p_unit: r.u || null, p_area: u ? u.area : null, p_value: r.v || null,
          p_with: r.m2 === undefined || r.m2 === null || !team[r.m2] ? null : team[r.m2].id,
          /* a manager's entry is for the person he chose. Not on a contract made from a reservation: it
             keeps that reservation's names, whoever they are. A sales agent's entry is always his own. */
          p_of: r.of || null, p_for: lead && !r.of && team[r.m] && team[r.m].id !== me.id ? team[r.m].id : null,
          /* ELIWAH build 19: a deal's project is its unit's; a meeting's is the one chosen */
          p_project: u && u.project ? u.project : (r.pj || null),
          p_client_ref: 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12)
        };
        /* build 141: a contract carries the plan it was signed on, and the store refuses one without
           (MM_NO_PLAN). The three values go with a contract only: the store finds its function by the
           names it is sent, and every other kind is sent exactly what it was sent before. */
        if (r.k === 'contract') { body.p_plan = r.pl || null; body.p_plan_down = r.pl ? r.pd : null; body.p_plan_years = r.pl ? r.py : null; }
        /* build 145: the answer to "No meeting with this company is recorded. Was there one?" (the store asks,
           MM_MEETING_ASKED); and on a meeting, online or in person. Sent only when there is one. */
        if (r.met) { body.p_met_on = iso(r.met.date); body.p_online = !!r.met.on; }
        if (r.nm) { body.p_no_meeting = r.nm; body.p_note = r.note || null; }
        if (r.k === 'meeting' && typeof r.on === 'boolean') body.p_online = r.on;
        var kept;
        return rpc('mm_record', body).then(function (saved) {
          var e = row(saved); kept = saved;
          if (!e) throw new Error('MM_FAILED');
          /* the meeting saved in the same step carries the entry's reference and ":met"; it is fetched so the
             page counts it at once. If that read fails, the next opening of the page has it. */
          if (!r.met) return e;
          return MM.auth.call('/rest/v1/mm_events?select=*&client_ref=eq.' + encodeURIComponent(body.p_client_ref + ':met')).then(function (x) {
            var m = x && x.status === 200 && Array.isArray(x.body) && x.body[0] ? row(x.body[0]) : null;
            if (m && !events.some(function (y) { return y.id === m.id; })) events.push(m);
            return e;
          }, function () { return e; });
        }).then(function (e) {
          put(e, kept);
          if (e.k === 'contract' && e.of) events.concat(before).forEach(function (x) { if (x.id === e.of) { x.end = 'contract'; x.endD = e.d; } });
          return e;
        });
      },
      remove: function (id) {
        var e = events.filter(function (x) { return x.id === id; })[0];
        if (!removable(e)) return Promise.reject(new Error('MM_TOO_LATE'));
        return rpc('mm_take_back', { p_id: id }).then(function () {
          if (e.of) events.forEach(function (x) { if (x.id === e.of) { delete x.end; delete x.endD; } });
          events.splice(events.indexOf(e), 1);
          return true;
        });
      },
      removable: removable,
      /* a reservation is cancelled by the manager of the team, never by a sales agent. It is kept and
         marked; the cancellation is its own row, with its own date and reason. */
      cancel: function (id, date, why) {
        if (!lead || above || adm) return Promise.reject(new Error('MM_NOT_ALLOWED'));
        return rpc('mm_cancel', { p_reservation: id, p_date: iso(date), p_why: why }).then(function (saved) {
          var e = row(saved);
          if (!e) throw new Error('MM_FAILED');
          put(e, saved);
          events.concat(before).forEach(function (x) { if (x.id === e.of) { x.end = 'cancel'; x.endD = e.d; } });
          return e;
        });
      },
      /* REMOVING A WRONG ENTRY, WITH A REASON (build 136; the store's mm_remove). The manager for his own
         team, never a contract; the store decides, keeps the whole entry with the reason in the history,
         and refuses with a code the page has the words for. Only where someone leads. */
      /* a director corrects for his teams (his word, 2026-10-10); the CCO reads only (the store: mm_remove) */
      /* ELIWAH build 38 (his word, 21 Dec 2026: "allow the sales to undo an entry ... a reason ... the admin notified"): a sales agent too (his own, any day), and the CCO. Never a contract. The admin has her own path. */
      removeWhy: adm ? undefined : function (id, reason) {
        var e = events.filter(function (x) { return x.id === id; })[0];
        if (!e) return Promise.reject(new Error('MM_NO_SUCH_ENTRY'));
        return rpc('mm_remove', { p_id: id, p_reason: reason }).then(function () {
          if (e.of) events.forEach(function (x) { if (x.id === e.of) { delete x.end; delete x.endD; } });
          events.splice(events.indexOf(e), 1);
          return true;
        });
      },
      /* HANDING AN OFFER HE SENT TO ONE OF HIS SALES AGENTS (build 140; the store's mm_hand_over). `to` is
         the agent's place in `team`. A hand-over already made is changed with a reason. The store decides
         and writes the line of the history; it refuses with a code the page has the words for. */
      /* ELIWAH 13 Dec 2026: a director and the CCO hand their own offers over too (db/apply-13-cco.js) */
      handOver: !lead || adm || !/^(sales_manager|director|cco)$/.test(me.role) ? undefined : function (id, to, reason) {
        var e = events.filter(function (x) { return x.id === id; })[0];
        if (!e || !team[to]) return Promise.reject(new Error('MM_NO_SUCH_ENTRY'));
        return rpc('mm_hand_over', { p_offer: id, p_to: team[to].id, p_reason: reason || null }).then(function (saved) {
          var n = row(saved);
          if (!n) throw new Error('MM_FAILED');
          events[events.indexOf(e)] = n;
          return n;
        });
      },
      /* the first month: who has opened the app (null when the store does not say), who sent before these entries, whose companies */
      hasOpened: function (i) { var id = team[i] && team[i].id; if (early[id] || events.some(function (e) { return e.by === i; })) return true; return got.opened ? !!got.opened[id] : null; },
      early: function (i) { return !!team[i] && !!early[team[i].id]; },
      servers: function (i) { return servedBy[i] || []; },
      inPool: function (i) { return !!open[i] && !waits[i] && (!given[ids[i]] || !!servedBy[i] || (me.role === 'cco' && !sc)); },
      monthTeams: monthTeams,
      /* what came of an offer, said by its sales agent or by his manager (the store's mm_answer decides who may) */
      answer: me.role !== 'sales' && me.role !== 'sales_manager' ? undefined : function (id, word, note) {
        var e = events.filter(function (x) { return x.id === id; })[0];
        if (!e) return Promise.reject(new Error('MM_NO_SUCH_ENTRY'));
        return rpc('mm_answer', { p_offer: id, p_answer: word || null, p_note: note || null }).then(function (saved) {
          var n = row(saved);
          if (!n) throw new Error('MM_FAILED');
          events[events.indexOf(e)] = n;
          return n;
        });
      },
      reset: function () { /* nothing is kept on the phone */ }
    };
  }

  function loadStore() {
    var P = moray(), s = MM.auth.current();
    if (!P || !P.inventory || !s) return Promise.reject(new Error('My activity is not set up.'));
    var from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - SPAN);
    var since = from.getFullYear() + '-' + String(from.getMonth() + 1).padStart(2, '0') + '-' + String(from.getDate()).padStart(2, '0');
    var get = function (path, o) {
      return MM.auth.call(path, o).then(function (x) {
        if (x.status !== 200 || !Array.isArray(x.body)) throw new Error('The store did not answer.');
        return x.body;
      });
    };
    /* EVERY ROW, WHATEVER THE STORE'S PAGE SIZE (build 135). The store hands over at most one page of
       rows per question (a thousand), whatever limit is asked for, and says nothing when it stops
       there. One sales agent's twelve weeks fit in a page; a team's do not, and a manager's figures
       would simply be too small. So the rows are asked for page by page. A sales agent's are asked
       again only when a page came back full; a manager's until a page comes back empty, so that a
       smaller page size set on the store one day cannot cut his team's figures short either. */
    var whole = s.role !== 'sales';
    var soft = function (path) { return pages(path, true).catch(function () { return []; }); };
    var pages = function (path, toTheEnd) {
      var size = 1000, out = [];
      var next = function (from) {
        return get(path + '&limit=' + size + '&offset=' + from).then(function (rows) {
          out = out.concat(rows);
          return rows.length && (whole || toTheEnd || rows.length >= size) ? next(from + rows.length) : out;
        });
      };
      return next(0);
    };
    var more = function (company) { return pages('/rest/v1/mm_events?select=*&on_date=lt.' + since + (company ? '&company_id=eq.' + company : '') + '&order=on_date.asc,at_min.asc,id.asc'); };
    return Promise.all([
      MM.inventory.load(P.inventory),
      get('/rest/v1/mm_people?select=id,name,title,staff_code,role,team_id,active'),
      get('/rest/v1/mm_teams?select=id,name,manager_id,director_id'),
      /* build 137: the companies too, page by page. The final list is about two thousand names
         (Muhanad, 2026-10-10), and one question would have handed back the first thousand in
         silence: every company from the middle of the alphabet on would have had no page. */
      pages('/rest/v1/mm_companies?select=id,name,active,pending,merged_into,proposed_by,created_at&order=name.asc,id.asc', true),
      pages('/rest/v1/mm_events?select=*&on_date=gte.' + since + '&order=on_date.asc,at_min.asc,id.asc'),
      s.role === 'sales' ? get('/rest/v1/rpc/mm_team_followups', { method: 'POST', body: {} }) : Promise.resolve([]),
      /* build 149: who serves a company. Three small questions, each answered with nothing when the store
         does not have them yet, so the page works the same on a database before that paste. */
      soft('/rest/v1/mm_companies?select=id&assigned=eq.true'),
      soft('/rest/v1/mm_company_agents?select=company_id,person_id'),
      soft('/rest/v1/mm_company_asks?select=company_id,person_id,status'),
      /* Round 1: the summary of everything before them, and the reservations of that time still open */
      MM.auth.call('/rest/v1/rpc/mm_older', { method: 'POST', body: { p_before: since } }).then(function (x) { return x.status === 200 && x.body && Array.isArray(x.body.groups) ? x.body : null; }, function () { return null; }),
      /* the first month: which of the sales agents he leads have opened the app; null when the store does not say */
      s.role === 'sales' ? Promise.resolve(null) : MM.auth.call('/rest/v1/rpc/mm_team_opened', { method: 'POST', body: {} }).then(function (x) {
        if (x.status !== 200 || !Array.isArray(x.body)) return null;
        var o = {}; x.body.forEach(function (p) { if (p.opened) o[p.id] = 1; }); return o;
      }, function () { return null; }),
      /* build 47: the day each agent who left him did so, and who has their given companies now */
      s.role !== 'sales_manager' && s.role !== 'director' ? Promise.resolve(null) : MM.auth.call('/rest/v1/rpc/mm_kept', { method: 'POST', body: {} }).then(function (x) { return x.status === 200 && x.body && x.body.left ? x.body : null; }, function () { return null; })
    ]).then(function (a) {
      /* no summary (a store that does not have it yet): the older entries themselves, so nothing is ever left out in silence */
      return a[9] ? a : more().then(function (rows) { a[4] = rows.concat(a[4]); return a; });
    }).then(function (a) {
      var sum = a[9] || { groups: [], open: [] };
      a[4] = (sum.open || []).concat(a[4]);
      /* ELIWAH 13 Dec 2026: the team a director or the CCO chose on Team Pulse (manager.html?team=<id>); a team that is
         not on the store is no choice, and every team shows */
      var pick = null;
      if (s.role === 'director' || s.role === 'cco') {
        try { pick = new URLSearchParams(location.search).get('team'); } catch (e) { pick = null; }
        if (pick && !a[2].some(function (x) { return x.id === pick; })) pick = null;
      }
      var make = function () { return buildStore(a[0], { people: a[1], teams: a[2], companies: a[3], events: a[4], follow: a[5], given: a[6], agents: a[7], asks: a[8], scope: pick ? { teams: [pick] } : null, past: sum.groups, more: more, opened: a[10], kept: a[11] }, s); };
      /* build 132: making the book out of the answers is real work, and on My activity they can arrive
         while the pulse is drawing its lines. Then it waits for the lines to rest (MM.entry.calm, js/manager.js). */
      var e = MM.entry;
      if (!e || !e.calm) return make();
      return new Promise(function (ok, no) { e.calm(function () { try { ok(make()); } catch (x) { no(x); } }); });
    });
  }

  /* Resolves to the book; rejects when the inventory cannot be read, because a
     deal with an invented unit and price is worse than no page. */
  function load() {
    if (MM.auth && MM.auth.real && MM.auth.real()) return loadStore();
    var P = moray();
    if (!P || !P.inventory || !CONFIG.salesTeam) return Promise.reject(new Error('The manager view is not set up.'));
    return MM.inventory.load(P.inventory).then(build);
  }

  /* build 220: the admin's page has read the rows already; `got` as loadStore makes it, with scope and demo */
  MM.managerBook = { load: load, _store: buildStore, forAdmin: function (got, session) { var B = buildStore({ all: [], units: [] }, got, session); B.demo = !!got.demo; return B; } };
}(typeof window !== 'undefined' ? window : globalThis));
