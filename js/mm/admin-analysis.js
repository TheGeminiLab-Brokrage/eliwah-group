/* ------------------------------------------------------------------
   Main Marks — THE ADMIN'S ANALYSIS (build 211).
   Muhanad, 27 Nov 2026: "she should be having an analysis tab. She can
   print reports and she should be having the whole brokerage company
   history ... visibility on all the teams, the directors ... in the
   companies, two tabs inside the company tab where she's able to make any
   actions, and also have a list of the active companies, the inactive, the
   gone quiet companies ... and it should be looking with the UI experience
   we already gained". He chose a dashboard of her own (not the CCO's Team
   Pulse), Companies as Manage | Activity, and every report she needs.

   WHAT IS ON IT, in the look of her People tab (the CCO card, the director
   tabs, the manager cards, the team's pane of glass) and My activity's date
   switch:
     - the headline: sales in the dates, against the time before
     - the companies: active of all listed, gone quiet, inactive, never asked
     - the activity: special requests, broadcasts, orientations, meetings
     - every director, his teams, each team's sales agents (the glass pane)
     - what needs her: gone-quiet companies, sales agents with nothing sent
     - the reports: team activity, companies, sales, inventory (PDF, Excel)
   Companies › Activity: the four groups across every team; a company opens
   with its whole history, newest first.

   BUILD 220 (Muhanad, 29 Nov 2026: "would it be exactly how it is in the
   manager view"). The note that stood here said the rules were Team
   Pulse's. They were not: active, gone quiet and inactive were counted
   from the chosen dates, Team Pulse counts them from today. Now the tab IS
   Team Pulse: js/manager.js draws the cards, the lists, the sheets and the
   reports from the book of the teams she chose (every team, one director's,
   one team), and this file gives it the rows and the page:
     Overview   Team Pulse's Home, with the sales on top and every director
     Team       Team Pulse's Team (no target is shown to her)
     Downloads  Team Pulse's files
   and Companies > Activity is Team Pulse's Companies.
   What stays here: the directors, a team's pane, and the files the Reports
   page asks for (their states by the same rule, states()).
     special request = an offer to a company; broadcast = an offer to none
     active    = asked in the last 14 days; gone quiet = in the last 28;
     inactive  = before that; never = no request
     sales     = contracts signed in the dates; a split contract is half each
     an offer still in a manager's name waits for its sales agent: it counts
     on the company, in no team figure (build 140)
   It reads mm_events as the History does (the store lets the admin read
   every row), and on the demo link admin-demo.js answers the same question.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  var MM = root.MM;

  MM.adminAnalysis = function (X) {
    var t = MM.t, esc = X.esc, nm = X.nm, AR = MM.isArabic;
    var ev = null, busy = false, failed = false;
    var lastV = null, lastW = null, scope = 'all', view = 'overview', PU = null, KEEP = {}, keepNext = false, cview = 'manage', dirPick = null, paneTeam = null, opener = null;

    /* ---- the rows ---- */
    function load() {
      busy = true;
      return X.getAll('/rest/v1/mm_events?select=*&order=id.asc')
        .then(function (rows) { 
          /* build 47: an entry of a team that has no manager (the first days) belongs to the team of the manager the store gives it */
          var tms = X.teams(), none = {}, lead = {}; tms.forEach(function (x) { if (x.manager_id) lead[x.manager_id] = x.id; else none[x.id] = 1; });
          rows = rows.map(function (e) { return none[e.team_id] && lead[e.manager_id] ? Object.assign({}, e, { team_id: lead[e.manager_id] }) : e; });
          ev = rows.slice().sort(function (a, b) { return a.on_date < b.on_date ? -1 : a.on_date > b.on_date ? 1 : 0; }); busy = false; failed = false; }, function () { busy = false; failed = true; });
    }
    function ready(then) {
      if (ev || busy) return;
      load().then(then);
    }

    /* ---- the days ---- */
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function back(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return iso(d); }
    function shift(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); }
    function span(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5) + 1; }
    var OV = null;                        /* build 218: the Reports page's own dates, while one of these reports is made for it */
    function range() {
      if (OV) return OV;
      return PU ? PU.days() : { from: back(29), to: back(0) };
    }
    function before(r) { var n = span(r.from, r.to); return { from: shift(r.from, -n), to: shift(r.from, -1) }; }
    /* in a file: Arabic has a word between the two dates (the PDF lays "2026 - 29" out as one left-to-right run) */
    function fileRange(r) { return r.from === r.to ? X.dayText(r.to) : X.dayText(r.from) + (AR ? ' إلى ' : ' – ') + X.dayText(r.to); }
    function inR(e, r) { return e.on_date >= r.from && e.on_date <= r.to; }
    /* the same dates in English, for a PDF's band (his rule: always English) */
    function dayEn(iso) { var p = String(iso || '').split('-'); try { return p.length === 3 ? new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]))) : ''; } catch (e) { return String(iso || ''); } }
    function rangeEnOf(r) { return r.from === r.to ? dayEn(r.to) : dayEn(r.from) + ' – ' + dayEn(r.to); }
    function rangeText(r) { return r.from === r.to ? X.dayText(r.to) : X.dayText(r.from) + ' – ' + X.dayText(r.to); }

    /* ---- the figures ---- */
    function kindOf(e) { return e.kind === 'offer' ? (e.company_id ? 'special' : 'broadcast') : e.kind; }
    function blank() { return { special: 0, broadcast: 0, orientation: 0, workshop: 0, meeting: 0, reservation: 0, contract: 0, cancel: 0, value: 0 }; }
    /* who: a person id (his half of a split), a team id (its half), or nothing (the whole company) */
    /* whole: every row (a company's own figures), the offers that still wait in a manager's name too */
    function tally(list, who, tid, whole) {
      var o = blank();
      list.forEach(function (e) {
        if (!whole && waits(e)) return;
        var mine = who ? (e.person_id === who || e.person2_id === who) : tid ? (e.team_id === tid || e.team2_id === tid) : true;
        if (!mine) return;
        o[kindOf(e)]++;
        if (e.kind === 'contract') {
          var split = who ? !!e.person2_id : tid ? (!!e.team2_id && e.team2_id !== e.team_id) : false;
          o.value += Number(e.value || 0) / (split ? 2 : 1);
        }
      });
      return o;
    }
    /* BUILD 47, A SALES AGENT CHANGES TEAM. An entry counts for the team and the manager of its day. inTeam: one agent's
       entries made in one team. mates243: the agents a team's figures are made of: today's, then those who did some of it and
       are elsewhere now. managerOf: who managed the agent that day (the store writes it; before that, the team's manager). */
    function inTeam(list, pid, tid) { return list.filter(function (e) { return (e.person_id === pid && e.team_id === tid) || (e.person2_id === pid && e.team2_id === tid); }); }
    function mates243(tid, list) {
      var here = {}; list.forEach(function (e) { if (e.team_id === tid) here[e.person_id] = 1; if (e.team2_id === tid && e.person2_id) here[e.person2_id] = 1; });
      return X.people().filter(function (p) { return p.role === 'sales' && here[p.id] && p.team_id !== tid; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    }
    function elsewhere(p) { return p.name + ' (' + t('now in another team') + ')'; }
    function managerOf(e, pid) { var two = pid && e.person2_id === pid && e.person_id !== pid, m = two ? e.manager2_id : e.manager_id, tm = X.team(two ? e.team2_id : e.team_id); return m !== undefined ? m : tm ? tm.manager_id : null; }
    function waits(e) { if (e.kind !== 'offer') return false; var p = X.person(e.person_id); return !!p && /^(sales_manager|director|cco)$/.test(p.role); }
    function listed() { return X.companies().filter(function (c) { return c.active && !c.pending && !c.merged_into; }); }
    /* every company of Team Pulse's list: those on the list, and one switched off that an entry stands on */
    function pool() {
      var used = {};
      ev.forEach(function (e) { if (e.company_id) used[e.company_id] = 1; });
      return X.companies().filter(function (c) { return !c.merged_into && (c.active || used[c.id]); });
    }
    /* each company: its requests in the dates and altogether, the last one, its state ON A DAY (today, unless told): Team
       Pulse's rule, stateAt() in js/manager.js */
    function states(r, at) {
      var by = {}; at = at || back(0);
      ev.forEach(function (e) {
        if (e.kind !== 'offer' || !e.company_id || e.on_date > at) return;
        var b = by[e.company_id] || (by[e.company_id] = { n: 0, inR: 0, last: '', agents: {} });
        b.n++; if (e.on_date > b.last) b.last = e.on_date;
        if (inR(e, r)) { b.inR++; b.agents[e.person_id] = 1; }
      });
      var out = { active: [], quiet: [], inactive: [], never: [] };
      pool().forEach(function (c) {
        var b = by[c.id], age = b ? span(b.last, at) - 1 : 0, st = !b ? 'never' : age < 14 ? 'active' : age < 28 ? 'quiet' : 'inactive';
        out[st].push({ c: c, b: b || { n: 0, inR: 0, last: '', agents: {} } });
      });
      out.active.sort(function (a, b) { return b.b.inR - a.b.inR || b.b.n - a.b.n || a.c.name.localeCompare(b.c.name); });
      ['quiet', 'inactive'].forEach(function (k) { out[k].sort(function (a, b) { return a.b.last < b.b.last ? 1 : a.b.last > b.b.last ? -1 : 0; }); });
      out.never.sort(function (a, b) { return a.c.name.localeCompare(b.c.name); });
      return out;
    }
    var STATE = { active: t('Active'), quiet: t('Gone quiet'), inactive: t('Inactive'), never: t('Never asked') };
    var STATE_NOTE = { active: t('Asked for an offer in the last two weeks.'), quiet: t('Was asking, then nothing for two weeks. The early warning.'), inactive: t('No request for a month.'), never: t('Has not asked for an offer yet.') };

    /* the people of the company's sales side */
    var SELLS = { sales: 1, sales_manager: 1 };
    function sellers() { return X.people().filter(function (p) { return SELLS[p.role]; }); }
    function teamsOf(dirId) { return X.teams().filter(function (tm) { return dirId === 'free' ? !tm.director_id : tm.director_id === dirId; }); }
    function directors() { return X.people().filter(function (p) { return p.role === 'director' && p.active; }).sort(X.bySeniority); }
    function members(tm) { return sellers().filter(function (p) { return p.team_id === tm.id; }).sort(function (a, b) { return (b.role === 'sales_manager') - (a.role === 'sales_manager') || (b.active - a.active) || a.name.localeCompare(b.name); }); }

    /* ---- money and numbers ---- */
    function short(v) {
      v = Number(v) || 0;
      if (v >= 1e9) return (Math.round(v / 1e8) / 10) + 'B';
      if (v >= 1e6) return (Math.round(v / 1e5) / 10) + 'M';
      if (v >= 1e3) return Math.round(v / 1e3) + 'K';
      return String(Math.round(v));
    }
    /* one and many, in both languages (the Arabic keys carry the number after the word) */
    /* the keys, for the Arabic check: t('{n} meetings') t('{n} reservations') t('{n} requests') */
    /* t('{n} sales agents') t('{n} sent nothing') */
    var MANY = { meeting: [t('1 meeting'), '{n} meetings'], reservation: [t('1 reservation'), '{n} reservations'], request: [t('1 request'), '{n} requests'], agent: [t('1 sales agent'), '{n} sales agents'], idle: [t('1 sent nothing'), '{n} sent nothing'], orientation: [t('1 orientation'), '{n} orientations'], workshop: [t('1 workshop'), '{n} workshops'] };
    function many(n, w) { return n === 1 ? MANY[w][0] : t(MANY[w][1], { n: n }); }
    function egp(v) { return t('EGP {n}', { n: short(v) }); }
    function versus(now, was, money) {
      if (was === null || was === undefined) return '';
      var d = now - was;
      if (!d) return '<p class="adm-vs">' + t('The same as the time before') + '</p>';
      var n = money ? egp(Math.abs(d)) : Math.abs(d);
      return '<p class="adm-vs ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + t(d > 0 ? '{n} more than the time before' : '{n} less than the time before', { n: n }) + '</p>';
    }

    /* ---- BUILD 220, TEAM PULSE'S OWN ENGINE (js/manager.js, data-view="admin") ---- */
    function scopeTeams() {
      var k = scope.split(':');
      return k[0] === 'team' ? [k[1]] : k[0] === 'dir' ? teamsOf(k[1]).map(function (x) { return x.id; }) : null;
    }
    function scopeLabel() {
      var k = scope.split(':'), d;
      if (k[0] === 'team') return X.teamLabel(X.team(k[1]));
      if (k[0] === 'dir') { d = X.person(k[1]); return d ? t('{name}’s teams', { name: d.name }) : t('No director yet'); }
      return t('Every team');
    }
    function pulse() {
      if (PU) return PU;
      var book = MM.managerBook.forAdmin({ people: X.people(), teams: X.teams(), companies: X.companies(), events: ev, scope: { teams: scopeTeams() }, demo: X.demo }, X.session);
      PU = MM.pulse(book, {
        keep: KEEP, label: scopeLabel, toast: X.toast, make: make, sheet: X.pulseSheet, shut: X.closeSheet, entry: function (id) { X.entry(id); }, history: historyOf,
        draw: function (keep) { var y = root.scrollY; keepNext = keep; X.draw(); keepNext = false; root.scrollTo(0, keep ? y : 0); },
        go: function (k) { if (k === 'companies') { cview = 'activity'; X.go('companies'); } else { view = k === 'team' ? 'team' : 'overview'; X.go('analysis'); } }
      });
      return PU;
    }
    /* is Team Pulse's own drawing on the screen now */
    function engine() { return !!PU && !!ev && (X.tab() === 'analysis' || (X.tab() === 'companies' && cview === 'activity')); }
    function mounted() { if (engine()) PU.mounted(keepNext); }
    function owns(e) {
      var T = e.target, sh;
      if (!PU || !T.closest) return false;
      if (T.closest('#glass, .cal190')) return true;
      if ((sh = T.closest('#sheet'))) return sh.dataset.tp === '1';
      return !!T.closest('#scr') && (engine() || !!T.closest('.chart'));
    }
    /* a company's whole history, under its sheet: every entry opens to its correction */
    function historyOf(id) {
      var mine = ev.filter(function (e) { return e.company_id === id; }).slice().sort(function (a, b) { return a.on_date < b.on_date ? 1 : a.on_date > b.on_date ? -1 : (b.at_min || 0) - (a.at_min || 0); });
      return '<p class="sec">' + t('The whole history, newest first') + ' · ' + mine.length + '</p>' + (mine.length ? '<div class="rows an adm-hist">' + mine.map(function (e) {
        var p = X.person(e.person_id), tm = X.team(e.team_id), bits = [X.dayText(e.on_date), p ? p.name : '', tm ? X.teamLabel(tm) : ''];
        if (e.unit_code) bits.push(e.unit_code);
        return '<button class="row" type="button" data-ent="' + esc(e.id) + '"><span class="nm">' + esc(KIND[kindOf(e)] || e.kind) + '</span><span class="sub">' + esc(bits.filter(Boolean).join(' · ')) + '</span><span class="val code">' + (e.value && e.kind !== 'offer' ? esc(egp(e.value)) : '') + '</span></button>';
      }).join('') + '</div>' : '<p class="note">' + t('Nothing recorded with this company yet.') + '</p>');
    }
    function scopeBtn() { return '<button class="adm-scope" type="button" data-an-scope="1"><span>' + esc(scopeLabel()) + '</span><i aria-hidden="true"></i></button>'; }
    function pickScope() {
      var row = function (k, name, sub) { return '<button class="row" type="button" data-an-set="' + esc(k) + '" aria-pressed="' + (scope === k) + '"><span class="nm">' + nm(name) + (scope === k ? ' <b class="adm-tag">' + t('Shown now') + '</b>' : '') + '</span>' + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</button>'; };
      var count = function (tm) { return many(members(tm).filter(function (p) { return p.active && p.role === 'sales'; }).length, 'agent'); };
      var group = function (id, name) {
        var tms = teamsOf(id); if (!tms.length) return '';
        return '<p class="sec">' + nm(name) + '</p><div class="rows an">' + (id !== 'free' && tms.length > 1 ? row('dir:' + id, t('{name}’s teams', { name: name }), t('{n} teams', { n: tms.length })) : '') + tms.map(function (tm) { return row('team:' + tm.id, X.teamLabel(tm), count(tm)); }).join('') + '</div>';
      };
      X.showSheet('<div><h3>' + t('Whose activity?') + '</h3><p class="role">' + t('What is chosen here is what every figure, list and file shows.') + '</p></div><div class="form"><div class="rows an">' + row('all', t('Every team'), '') + '</div>' +
        directors().map(function (d) { return group(d.id, d.name); }).join('') + group('free', t('No director yet')) + '</div>');
    }
    function setScope(k) { scope = k; PU = null; X.closeSheet(); X.draw(); root.scrollTo(0, 0); }
    function views() {
      var V = [['overview', t('Overview')], ['team', t('Team')], ['lists', t('Downloads')]], at = V.map(function (x) { return x[0]; }).indexOf(view), was = lastW === null ? at : lastW; lastW = at;
      return '<div class="seg186 adm-seg" role="group" aria-label="' + esc(t('Analysis')) + '" style="grid-template-columns:repeat(3,1fr);--n:3"><span class="pill186" style="--n:3;--a:' + was + ';--b:' + at + '"></span>' + V.map(function (x) { return '<button type="button" data-an-view="' + x[0] + '" aria-pressed="' + (view === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    }
    function waitBox() {
      if (failed) return '<section class="card"><p class="note bad">' + t('The figures could not be read. Check the connection and open the tab again.') + '</p><button class="btn ghost" type="button" data-an-retry="1">' + t('Try again') + '</button></section>';
      return '<section class="card"><p class="note">' + t('Reading the figures…') + '</p></section>';
    }
    function stat(n, label, attr) {
      return attr ? '<button type="button" class="adm-st" ' + attr + '><b>' + n + '</b><span>' + label + '</span></button>' : '<div><b>' + n + '</b><span>' + label + '</span></div>';
    }

    /* ==== THE ANALYSIS TAB ==== */
    function screen() {
      if (!ev) { ready(X.draw); return X.head(t('Analysis')) + waitBox(); }
      var P = pulse(), q = P.sum(), n = q.now, r = range(), html;
      html = X.head(t('Analysis'), t('Showing {dates} · {who}', { dates: '<b>' + P.range() + '</b>', who: nm(scopeLabel()) })) + scopeBtn() + views() + P.dates();
      if (view === 'team') return html + P.team();
      if (view === 'lists') return html + P.lists() + reportsCard();
      return html +
        '<section class="adm-top adm-hl"><p class="adm-k">' + t('Sales') + '</p><p class="adm-big"><small>' + (AR ? 'جنيه' : 'EGP') + '</small> ' + short(n.value) + '</p>' + versus(n.value, q.was ? q.was.value : null, true) +
        '<div class="adm-stats">' + stat(n.contract, t('Contracts')) + stat(n.reservation, t('Reservations')) + stat(n.cancel, t('Cancelled')) + '</div></section>' +
        P.home() + (scope === 'all' ? directorsBlock(ev.filter(function (e) { return inR(e, r); })) : '') + reportsCard();
    }
    function directorsBlock(now) {
      var dirs = directors(), free = teamsOf('free');
      if (!dirs.length && !free.length) return '';
      var keys = dirs.map(function (d) { return d.id; }).concat(free.length ? ['free'] : []);
      if (keys.indexOf(dirPick) === -1) dirPick = keys[0];
      var tabs = '<div class="adm-dtabs" role="tablist">' + keys.map(function (k) {
        var tms = teamsOf(k), v = tms.reduce(function (s, tm) { return s + tally(now, null, tm.id).value; }, 0), d = X.person(k);
        return '<button type="button" role="tab" data-an-dir="' + esc(k) + '" aria-selected="' + (dirPick === k) + '"><span>' + (d ? nm(d.name) : t('No director yet')) + '</span><small>' + egp(v) + '</small></button>';
      }).join('') + '</div>';
      var tms = teamsOf(dirPick);
      var cards = tms.map(function (tm) {
        var n = tally(now, null, tm.id), mg = X.person(tm.manager_id), ppl = members(tm).filter(function (p) { return p.active; });
        var quiet = ppl.filter(function (p) { if (p.role !== 'sales') return false; var x = tally(now, p.id); return !x.special && !x.broadcast; }).length;
        /* build 214: a row of one list; the badge says what it counts (it was a bare number with a hover title) */
        return '<button class="adm-mgr" type="button" data-an-team="' + esc(tm.id) + '">' +
          '<span class="adm-av">' + esc(X.initials(mg ? mg.name : tm.name)) + '</span><span class="adm-mgr-nm">' + nm(X.teamLabel(tm)) + '</span>' +
          '<span class="adm-mgr-sub">' + many(n.special, 'request') + ' · ' + many(n.meeting, 'meeting') + (quiet ? '<span class="adm-dot">' + many(quiet, 'idle') + '</span>' : '') + '</span>' +
          '<span class="adm-mgr-n"><b>' + short(n.value) + '</b> ' + t('EGP sales') + '</span></button>';
      }).join('');
      return '<p class="adm-k adm-k-pad">' + t('By director') + '</p>' + tabs + '<div class="adm-dpane"><p class="adm-k adm-k-pad">' + t('Teams') + '</p><div class="adm-mgrs">' + (cards || '<p class="note">' + t('No team yet.') + '</p>') + '</div></div>';
    }
    function reportsCard() {
      return '<section class="card" id="anReports"><h2>' + t('Reports') + '</h2><button class="btn" type="button" data-rp-start="1">' + t('Make a report') + '</button></section>';
    }

    /* ---- a team's pane of glass ---- */
    function openTeam(id) {
      var tm = X.team(id); if (!tm) return;
      var r = range(), now = ev.filter(function (e) { return inR(e, r); }), n = tally(now, null, id), d = X.person(tm.director_id);
      var old = mates243(id, now), rows = members(tm).concat(old).map(function (p) {
        var x = tally(inTeam(now, p.id, id), p.id);
        var bits = [many(x.orientation, 'orientation'), many(x.workshop, 'workshop'), many(x.meeting, 'meeting'), many(x.reservation, 'reservation')].filter(function (w, i) { return [x.orientation, x.workshop, x.meeting, x.reservation][i]; });
        if (x.contract) bits.push(egp(x.value));
        return '<div class="row flat' + (p.active && old.indexOf(p) === -1 ? '' : ' gone') + '"><span class="nm">' + nm(p.name) + (old.indexOf(p) !== -1 ? ' <b class="adm-tag">' + t('now in another team') + '</b>' : '') + (p.role === 'sales_manager' ? ' <b class="adm-tag">' + t('Manager') + '</b>' : '') + '</span><span class="sub">' + (bits.join(' · ') || t('No visit, no meeting')) + '</span><span class="val">' + x.special + '<small>' + t('requests') + '</small></span></div>';
      }).join('');
      var w = document.getElementById('aw');
      if (!w) { w = document.createElement('div'); w.id = 'aw'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); document.body.appendChild(w); }
      if (!paneTeam) opener = document.activeElement;
      paneTeam = id;
      w.innerHTML = '<div class="adm-win"><button class="adm-wx" type="button" data-an-x="1" aria-label="' + esc(t('Close')) + '">✕</button>' +
        '<p class="eyebrow">' + (d ? nm(d.name) + ' · ' : '') + rangeText(r) + '</p><h3>' + nm(X.teamLabel(tm)) + '</h3>' +
        '<div class="adm-stats small">' + stat(short(n.value), t('EGP sales')) + stat(n.special, t('Special requests')) + stat(n.broadcast, t('Broadcasts')) + stat(n.orientation, t('Orientations')) + stat(n.workshop, t('Workshops')) + stat(n.meeting, t('Meetings')) + '</div>' +
        '<div class="rows an">' + rows + '</div>' +
        '<button class="btn" type="button" data-an-set="team:' + esc(id) + '">' + t('Open this team’s analysis') + '</button>' +
        '<button class="btn ghost" type="button" data-an-rep="team:' + esc(id) + '" data-an-as="pdf">' + t('This team’s report (PDF)') + '</button></div>';
      document.documentElement.classList.add('is-locked');
      if (rows.length > 5) { var rw = w.querySelector('.rows'); if (rw) { rw.classList.add('win'); rw.tabIndex = 0; } }
      requestAnimationFrame(function () { w.classList.add('on'); var x = w.querySelector('.adm-wx'); if (x) x.focus({ preventScroll: true }); });
    }
    function closeTeam() {
      var w = document.getElementById('aw'); if (!w || !paneTeam) return false;
      w.classList.remove('on'); paneTeam = null;
      document.documentElement.classList.remove('is-locked');
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
      return true;
    }

    /* ==== COMPANIES › ACTIVITY ==== */
    function companiesSwitch() {
      var at = cview === 'activity' ? 1 : 0, was = lastV === null ? at : lastV; lastV = at;
      return '<div class="seg186 adm-seg two" role="group" aria-label="' + esc(t('Brokerage companies')) + '"><span class="pill186" style="--a:' + was + ';--b:' + at + '"></span><button type="button" data-an-cv="manage" aria-pressed="' + (cview === 'manage') + '">' + t('Manage') + '</button><button type="button" data-an-cv="activity" aria-pressed="' + (cview === 'activity') + '">' + t('Activity') + '</button></div>';
    }
    function companies() {
      if (!ev) { ready(X.draw); return X.head(t('Companies')) + companiesSwitch() + waitBox(); }
      var P = pulse();
      return X.head(t('Companies'), t('Showing {dates} · {who}', { dates: '<b>' + P.range() + '</b>', who: nm(scopeLabel()) })) + companiesSwitch() + scopeBtn() + P.dates() + P.companies();
    }
    var KIND = { special: t('Special request'), broadcast: t('Broadcast'), orientation: t('Orientation'), workshop: t('Workshop'), meeting: t('Meeting'), reservation: t('Reservation'), contract: t('Contract'), cancel: t('Cancelled reservation') };
    function openCompany(id) { pulse().company(id); }

    /* ==== THE REPORTS (js/report.js, Team Pulse's own pages) ==== */
    var PAL = { green: '#1E9E78', yellow: '#E0A800', slate: '#7C8794', light: '#CFC8C0', orange: '#A8D957', black: '#070B15'   /* ELIWAH */, red: '#C4472F' };
    var CAP = 40;
    /* build 218: as Team Pulse's reports say it (a bare number stood under a long table); a company's whole history prints whole */
    function cap(tb) { var C = tb.whole ? 600 : CAP; if (tb.rows.length > C) { tb.pdfRows = tb.rows.slice(0, C); tb.more = t('{n} more rows are in the Excel file.', { n: tb.rows.length - C }); } return tb; }
    function teamOfP(p) { var tm = p && X.team(p.team_id); return tm ? X.teamLabel(tm) : ''; }
    function dirOfT(tm) { var d = tm && X.person(tm.director_id); return d ? d.name : t('No director yet'); }
    function base(title, kind, r, tiles, sections, answer) {
      var made = new Date(), me = X.session;
      var rep = { title: title, kind: t('Admin') + ' · ' + kind, range: fileRange(r),
        subtitle: t('Every team · {dates}', { dates: fileRange(r) }),
        by: t('Prepared by {name}, {title} · {date}', { name: me.name, title: t('Admin'), date: X.dayText(back(0)) }),
        demo: X.demo ? t('DEMO FIGURES. The activity in this file is invented for the demonstration.') : '', rtl: AR,
        /* 12 Dec 2026, his rule: the PDF's band and foot are always English (js/mm/report.js) */
        en: { title: MM.enOf(title), kind: 'Admin · ' + MM.enOf(kind), range: rangeEnOf(r), demoFoot: 'DEMO FIGURES',
          by: MM.tEn('Prepared by {name}, {title} · {date}', { name: me.name, title: 'Admin', date: dayEn(back(0)) }),
          demo: X.demo ? 'DEMO FIGURES. The activity in this file is invented for the demonstration.' : '' },
        answer: answer, summary: tiles, tilesMax: 10, sections: sections,
        meta: [[t('Dates'), fileRange(r)], [t('Made on'), made, 'datetime'], [t('Prepared by'), me.name], [t('What it covers'), t('Every team')]],
        labels: { summary: t('In these dates'), summarySheet: t('Summary'), analysis: t('What it shows'), demoFoot: t('DEMO FIGURES'), page: t('Page {n} of {m}'), continued: t('continued'), none: t('Nothing in these dates.'),
          where: t('Where it is in the app'), how: t('How it is counted'), sentence: t('In one sentence'), contents: t('In this report'), andMore: t('{n} more inside') },
        tables: [], notes: answer ? [answer] : [] };
      sections.forEach(function (s) { s.where = s.where || [t('Admin'), t('Analysis')]; (s.notes || []).forEach(function (x) { rep.notes.push(x); }); (s.tables || []).forEach(function (tb) { if (!tb.pdfOnly) rep.tables.push(tb); }); });
      return rep;
    }
    function agentCols() {
      return [{ h: t('Sales agent'), w: 24 }, { h: t('Team'), w: 22 }, { h: t('Special requests'), w: 11, type: 'int' }, { h: t('Broadcasts'), w: 10, type: 'int' }, { h: t('Orientations'), w: 10, type: 'int' }, { h: t('Workshops'), w: 10, type: 'int' },
        { h: t('Meetings'), w: 9, type: 'int' }, { h: t('Reservations'), w: 10, type: 'int' }, { h: t('Contracts'), w: 9, type: 'int' }, { h: t('Sales, EGP'), w: 16, type: 'money' }];
    }
    /* build 220: ten columns do not fit an upright page: two tables there, one in the Excel (as Team Pulse's peopleTables) */
    function inTwo(tb, a, b) {
      var part = function (name, at) { return cap({ pdfOnly: true, title: name, cols: at.map(function (i) { return tb.cols[i]; }), rows: tb.rows.map(function (r) { return at.map(function (i) { return r[i]; }); }) }); };
      tb.excelOnly = true;
      return [part(a, [0, 1, 2, 3, 4, 5]), part(b, [0, 6, 7, 8, 9]), tb];
    }
    function tilesOf(n) { return [[t('Sales, EGP'), n.value, 'money'], [t('Contracts'), n.contract], [t('Reservations'), n.reservation], [t('Special requests'), n.special], [t('Broadcasts'), n.broadcast], [t('Orientations'), n.orientation], [t('Workshops'), n.workshop], [t('Meetings'), n.meeting]]; }
    function describe(key) {
      var r = range(), now = ev.filter(function (e) { return inR(e, r); }), n = tally(now), at = key.indexOf(':'), kind = at === -1 ? key : key.slice(0, at), arg = at === -1 ? '' : key.slice(at + 1);
      var tms = X.teams(), people = sellers().filter(function (p) { return p.team_id && (p.active || tally(now, p.id).special); });
      if (kind === 'team') {
        if (arg) { tms = tms.filter(function (x) { return x.id === arg; }); people = people.filter(function (p) { return p.team_id === arg; }).concat(mates243(arg, now)); n = tally(now, null, arg); }
        var dirs = {}; tms.forEach(function (tm) { var k = dirOfT(tm); dirs[k] = (dirs[k] || 0) + tally(now, null, tm.id).value; });
        var teamRows = tms.map(function (tm) { var x = tally(now, null, tm.id); return [X.teamLabel(tm), dirOfT(tm), x.special, x.broadcast, x.orientation, x.workshop, x.meeting, x.reservation, x.contract, x.value]; });
        var agentRows = people.map(function (p) { var x = tally(arg ? inTeam(now, p.id, arg) : now, p.id); return [arg && p.team_id !== arg ? elsewhere(p) : p.name, teamOfP(p), x.special, x.broadcast, x.orientation, x.workshop, x.meeting, x.reservation, x.contract, x.value]; })
          .sort(function (a, b) { return b[9] - a[9] || b[2] - a[2]; });
        /* a manager is not a sales agent: never among those who sent nothing, and listed only with a row of their own */
        var lead = {}; people.forEach(function (p) { if (p.role === 'sales_manager') lead[p.name] = 1; });
        agentRows = agentRows.filter(function (x) { return !lead[x[0]] || x.slice(2).some(Number); });
        var idle = agentRows.filter(function (x) { return !lead[x[0]] && !x[2] && !x[3]; }).map(function (x) { return x[0]; });
        var title = arg ? X.teamLabel(tms[0]) : t('Team activity');
        var secs = [];
        if (!arg) secs.push({ kicker: t('Directors'), title: t('Sales by director'), text: [t('Contracts signed in the dates. A split contract counts half for each side.')], notes: [], charts: [{ type: 'hbar', title: t('Sales, EGP'), rows: Object.keys(dirs).map(function (k) { return [k, dirs[k], '', PAL.orange]; }) }], tables: [] });
        secs.push({ kicker: t('Teams'), title: t('Every team'), text: [t('Special requests are offers sent to a company; broadcasts go to no company in particular.')], notes: [],
          charts: [{ type: 'stacked', title: t('Offers sent, by team'), series: [{ name: t('Special requests'), color: PAL.black }, { name: t('Broadcasts'), color: PAL.light, ink: '#141210' }], rows: tms.map(function (tm) { var x = tally(now, null, tm.id); return [X.teamLabel(tm), [x.special, x.broadcast]]; }) }],
          tables: inTwo({ title: t('Teams'), cols: [{ h: t('Team'), w: 24 }, { h: t('Director'), w: 22 }].concat(agentCols().slice(2)), rows: teamRows }, t('Activity, by team'), t('Results, by team')) });
        secs.push({ kicker: t('Sales agents'), title: t('Every sales agent'), text: [t('Ranked by sales, then by special requests.')], notes: idle.length ? [t('Nothing sent in these dates: {names}.', { names: idle.join(', ') })] : [], charts: [], tables: inTwo({ title: t('Sales agents'), cols: agentCols(), rows: agentRows }, t('Activity, by sales agent'), t('Results, by sales agent')) });
        return base(title, t('Team activity'), r, tilesOf(n), secs, t('{a} special requests and {b} contracts in these dates.', { a: n.special, b: n.contract }));
      }
      if (kind === 'companies') {
        var st = states(r), row = function (x) { return [x.c.name, x.b.inR, x.b.n, x.b.last ? X.dayText(x.b.last) : '', Object.keys(x.b.agents).map(function (id) { var p = X.person(id); return p ? p.name : ''; }).join(', ')]; };
        var cols = [{ h: t('Brokerage company'), w: 30 }, { h: t('Requests in the dates'), w: 12, type: 'int' }, { h: t('Requests, all'), w: 10, type: 'int' }, { h: t('Last request'), w: 14 }, { h: t('Sales agents'), w: 34 }];
        var secsC = ['active', 'quiet', 'inactive', 'never'].map(function (k) {
          return { kicker: t('Companies'), title: STATE[k] + ' · ' + st[k].length, text: [STATE_NOTE[k]], notes: [], charts: [], tables: [cap({ title: STATE[k], cols: cols, rows: st[k].map(row) })] };
        });
        secsC[0].charts = [{ type: 'donut', title: t('Every listed company'), centre: t('companies'), rows: ['active', 'quiet', 'inactive', 'never'].map(function (k) { return [STATE[k], st[k].length, { active: PAL.green, quiet: PAL.yellow, inactive: PAL.slate, never: PAL.light }[k]]; }) }];
        return base(t('Brokerage companies'), t('Companies'), r, [[t('Listed companies'), pool().length]].concat(['active', 'quiet', 'inactive', 'never'].map(function (k) { return [STATE[k], st[k].length]; })), secsC,
          t('{a} of {b} companies asked for an offer in the last two weeks.', { a: st.active.length, b: pool().length }));
      }
      if (kind === 'sales') {
        var deals = now.filter(function (e) { return e.kind === 'reservation' || e.kind === 'contract' || e.kind === 'cancel'; }).slice().reverse();
        var co = function (id) { var c = X.companies().filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; };
        var dealRows = deals.map(function (e) { var p = X.person(e.person_id), p2 = X.person(e.person2_id); return [X.dayText(e.on_date), KIND[kindOf(e)], co(e.company_id), p ? p.name : '', p2 ? p2.name : '', teamOfP(p), e.unit_code || '', e.value ? Number(e.value) : '']; });
        var dcols = [{ h: t('Date'), w: 14 }, { h: t('What'), w: 16 }, { h: t('Brokerage company'), w: 22 }, { h: t('Sales agent'), w: 18 }, { h: t('Split with'), w: 14 }, { h: t('Team'), w: 18 }, { h: t('Unit code'), w: 10 }, { h: t('Price, EGP'), w: 16, type: 'money' }];
        var byTeam = X.teams().map(function (tm) { var x = tally(now, null, tm.id); return [X.teamLabel(tm), x.value, '', PAL.orange]; }).filter(function (x) { return x[1]; });
        var tb = cap({ title: t('Reservations and contracts'), cols: dcols, rows: dealRows });
        var signed = deals.filter(function (e) { return e.kind === 'contract'; });
        if (signed.length) tb.total = ['', t('Contracts signed'), signed.length, '', '', '', '', signed.reduce(function (s, e) { return s + Number(e.value || 0); }, 0)];
        return base(t('Sales'), t('Sales'), r, tilesOf(n).slice(0, 3).concat([[t('Cancelled'), n.cancel]]), [
          { kicker: t('Results'), title: t('Sales by team'), text: [t('Contracts signed in the dates. A split contract counts half for each side.')], notes: [], charts: byTeam.length ? [{ type: 'hbar', title: t('Sales, EGP'), rows: byTeam }] : [], tables: [] },
          { kicker: t('The record'), title: t('Reservations and contracts'), text: [t('Every reservation, contract and cancellation, the newest first.')], notes: [], charts: [], tables: [tb] }],
          t('{a} contracts worth {b} in these dates.', { a: n.contract, b: egp(n.value) }));
      }
      return null;
    }
    function inventoryReport() {
      if (!MM.invExport || !MM.invExport.read) return Promise.reject(new Error('no inventory'));
      return MM.invExport.read().then(function (all) {
        var r = { from: back(0), to: back(0) }, secs = [], tiles = [];
        all.forEach(function (a) {
          var byLine = {};
          a.rows.forEach(function (x) { var k = x[5] || x[4] || '-'; var b = byLine[k] || (byLine[k] = [0, 0]); b[x[10] === t('Yes') ? 0 : 1]++; });
          var cols = [{ h: t('Unit'), w: 10 }, { h: t('Building (inventory)'), w: 13 }, { h: t('Floor'), w: 11 }, { h: t('Type'), w: 12 }, { h: t('Line'), w: 20 }, { h: t('Area m²'), w: 9, type: 'int' }, { h: t('Price'), w: 15, type: 'money' }, { h: t('Status'), w: 12 }];
          secs.push({ kicker: a.project.name, title: t('Available and on hold, by line'), text: [t('Every available unit and every unit on hold, as the app reads it now.')], notes: [],
            charts: [{ type: 'stacked', title: t('Units by line'), series: [{ name: t('Available'), color: PAL.green }, { name: t('On hold'), color: PAL.yellow, ink: '#141210' }], rows: Object.keys(byLine).map(function (k) { return [k, byLine[k]]; }) }],
            tables: [cap({ title: t('Units'), cols: cols, rows: a.rows.map(function (x) { return [x[0], x[1], x[3], x[4], x[5], x[6], x[8], x[9]]; }) })] });
          a.summary.slice(0, 3).forEach(function (s) { tiles.push([all.length > 1 ? a.project.name + ' · ' + s[0] : s[0], s[1]]); });
        });
        return base(t('Inventory'), t('Inventory'), r, tiles, secs, t('The inventory as the app reads it now.'));
      });
    }

    /* the PDF: jsPDF and the fonts fetched on the first one (as js/manager.js does) */
    var ARABIC = new RegExp('[' + String.fromCharCode(0x0600) + '-' + String.fromCharCode(0x06FF) + ']');
    var V = '?v=' + ((typeof CONFIG !== 'undefined' && CONFIG.build) || 0), got = {};
    function once(key, make) { if (!got[key]) got[key] = make().catch(function (e) { delete got[key]; throw e; }); return got[key]; }
    function script(src) { return once('s:' + src, function () { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src + V; s.onload = ok; s.onerror = function () { no(new Error('Could not load ' + src)); }; document.head.appendChild(s); }); }); }
    function b64(u8) { var s = '', CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
    function bytes(src) { return once('b:' + src, function () { return fetch(src + V).then(function (r) { if (!r.ok) throw new Error(src + ' answered ' + r.status); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); }); }); }
    var FACES = { en: [['normal', 'Montserrat-Regular.ttf', 'Manrope'], ['medium', 'Montserrat-Medium.ttf', 'ManropeMedium'], ['semi', 'Montserrat-SemiBold.ttf', 'ManropeSemi']],   /* ELIWAH: Montserrat */
      ar: [['normal', 'IBMPlexSansArabic-Regular.ttf', 'PlexArabic'], ['medium', 'IBMPlexSansArabic-Medium.ttf', 'PlexArabicMedium'], ['semi', 'IBMPlexSansArabic-SemiBold.ttf', 'PlexArabicSemi']] };
    function pdfBlob(rep) {
      var arabic = AR || ARABIC.test(JSON.stringify(rep)), files = [];
      (arabic ? ['en', 'ar'] : ['en']).forEach(function (lang) { FACES[lang].forEach(function (f) { files.push([lang].concat(f)); }); });
      return Promise.all([script('vendor/jspdf.umd.min.js'), script('js/mm/report.js'), arabic ? script('js/arabic.js') : null, arabic && !MM.pdf ? script('js/pdf.js') : null,
        Promise.all(files.map(function (f) { return bytes('vendor/fonts/' + f[2]); })), bytes('img/eliwah-report-logo.png').catch(function () { return null; })]).then(function (r) {
        var fonts = files.map(function (f, i) { return { lang: f[0], weight: f[1], file: f[2], family: f[3], base64: b64(r[4][i]) }; });
        var png = r[5], logo = null;
        if (png && png[1] === 0x50) { var dv = new DataView(png.buffer, png.byteOffset, png.byteLength); logo = { data: 'data:image/png;base64,' + b64(png), w: dv.getUint32(16), h: dv.getUint32(20) }; }
        return MM.report.build({ jsPDF: root.jspdf.jsPDF, arabic: MM.arabic, disarm: MM.pdf && MM.pdf.disarm, fonts: fonts, report: rep, hasArabicText: arabic, logo: logo }).output('blob');
      });
    }
    function viaFrame(blob, file) {
      try { var w = root.parent, hook = w && w !== root && w[/\.pdf$/i.test(file) ? 'MMview' : 'MMsave']; return typeof hook === 'function' && hook(blob, file) === true; } catch (e) { return false; }
    }
    function save(blob, file) {
      if (viaFrame(blob, file)) return true;
      var a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      return false;
    }
    /* a report handed over as the file she chose. made: the report, or the promise of one */
    function make(made, as, btn, r) {
      var failedNow = function (e) { if (root.console) console.error(e); X.toast(t('The file could not be made. Try again.')); };
      if (btn) { if (btn.disabled) return; btn.disabled = true; }
      var done = function () { if (btn) btn.disabled = false; };
      if (as === 'pdf') X.toast(t('Preparing the PDF…'));
      Promise.resolve(made).then(function (rep) {
        if (!rep) return done();
        var file = 'Eliwah Group - Admin - ' + String(rep.title).replace(new RegExp('[' + String.fromCharCode(0x2066) + '-' + String.fromCharCode(0x2069) + ']', 'g'), '').replace(/[\\\/:*?"<>|]/g, ' ').trim() + ' - ' + (r.from + (r.from === r.to ? '' : ' to ' + r.to)) + (X.demo ? ' - DEMO.' : '.');
        if (as === 'xlsx') {
          if (!save(new Blob([MM.xlsx.workbook(rep)], { type: MM.xlsx.type }), file + 'xlsx')) X.toast(t('Downloaded as Excel: {name}', { name: rep.title }));
          return done();
        }
        return pdfBlob(rep).then(function (blob) { if (!save(blob, file + 'pdf')) X.toast(t('Downloaded as PDF: {name}', { name: rep.title })); done(); });
      }).catch(function (e) { failedNow(e); done(); });
    }
    function download(key, as, btn) {
      if (!ev && key !== 'inventory') return;
      make(key === 'inventory' ? inventoryReport() : describe(key), as, btn, key === 'inventory' ? { from: back(0), to: back(0) } : range());
    }

    /* ---- taps ---- */
    function click(e) {
      var h = function (a) { return e.target.closest('[' + a + ']'); }, x;
      if (!h('data-ent') && !h('data-rp-from') && !e.target.closest('#closeSheet') && !e.target.closest('#aw') && owns(e) && PU.click(e)) return true;
      if ((x = h('data-an-set'))) { closeTeam(); view = 'overview'; setScope(x.dataset.anSet); return true; }
      if (h('data-an-scope')) { pickScope(); return true; }
      if ((x = h('data-an-view'))) { view = x.dataset.anView; X.draw(); root.scrollTo(0, 0); return true; }
      if (paneTeam) {
        if (h('data-an-x') || e.target.id === 'aw') { closeTeam(); return true; }
        if ((x = h('data-an-rep'))) { download(x.dataset.anRep, x.dataset.anAs, x); return true; }
        if (e.target.closest('#aw')) return true;
      }
      if ((x = h('data-an-cv'))) { cview = x.dataset.anCv; X.draw(); return true; }
      if ((x = h('data-an-state'))) { pulse().filter(x.dataset.anState); cview = 'activity'; X.go('companies'); return true; }
      if ((x = h('data-an-dir'))) { dirPick = x.dataset.anDir; X.draw(); return true; }
      if ((x = h('data-an-team'))) { openTeam(x.dataset.anTeam); return true; }
      if ((x = h('data-an-co'))) { openCompany(x.dataset.anCo); return true; }
      if ((x = h('data-an-rep'))) { download(x.dataset.anRep, x.dataset.anAs, x); return true; }
      if (h('data-an-retry')) { failed = false; X.draw(); return true; }
      return false;
    }

    /* ==== HOME (build 214): this month at a glance, whatever dates the Analysis tab shows ==== */
    function glance() {
      if (!ev) { ready(X.draw); return waitBox(); }
      var r = { from: back(29), to: back(0) }, b = before(r), n = tally(ev.filter(function (e) { return inR(e, r); })), w = tally(ev.filter(function (e) { return inR(e, b); })), st = states(r), sw = states(b, b.to), all = pool().length;
      var html = '<section class="adm-top adm-hl adm-glance"><p class="adm-k">' + t('The last 30 days') + '</p>' +
        '<div class="adm-two"><div><p class="adm-big"><small>' + (AR ? 'جنيه' : 'EGP') + '</small> ' + short(n.value) + '</p><p class="adm-cap">' + t('Sales') + '</p>' + versus(n.value, w.value, true) + '</div>' +
        '<div><p class="adm-big">' + st.active.length + ' <small>' + t('of {n}', { n: all }) + '</small></p><p class="adm-cap">' + t('Active companies') + '</p>' + versus(st.active.length, sw.active.length) + '</div></div>' +
        '<button class="also adm-link" type="button" data-go-tab="analysis">' + t('Open Analysis') + '</button></section>';
      return html;
    }

    return {
      screen: screen, glance: glance, companies: companies, cswitch: companiesSwitch, activity: function () { return cview === 'activity'; }, click: click, closePane: function () { return PU && PU.esc() ? true : closeTeam(); },
      refresh: function () { ev = null; PU = null; failed = false; },
      mounted: mounted, engine: engine, over: function (c) { if (PU) PU.over(c); }, find: function (q) { if (PU) PU.find(q); }, fit: function () { if (engine()) PU.fit(); }, shutGlass: function () { if (PU) PU.shutGlass(); },
      parts: function (id) { return pulse().parts(id); }, bars: function (id) { return pulse().bars(id); }, pool: pool,
      /* build 218: for js/admin-reports.js */
      events: function () { return ev; }, read: function () { return ev ? Promise.resolve() : load().then(function () { if (!ev) throw new Error('store'); }); }, inR: inR, before: before, span: span, shift: shift, back: back, rangeText: rangeText, fileRange: fileRange, tally: tally, inTeam: inTeam, mates: mates243, elsewhere: elsewhere, managerOf: managerOf, states: states, listed: listed,
      STATE: STATE, KIND: KIND, kindOf: kindOf, short: short, PAL: PAL, base: base, cap: cap, make: make,
      describe: function (r, k) { OV = { from: r.from, to: r.to }; try { return describe(k); } finally { OV = null; } },
      inventory: function (as, btn) { make(inventoryReport(), as, btn, { from: back(0), to: back(0) }); },
      /* for checks */
      _describe: function (k) { return ev ? describe(k) : null; }, _states: function () { return ev ? states(range()) : null; }, _pulse: function () { return pulse(); }, _scope: setScope, _view: function (v) { view = v; X.draw(); }
    };
  };
}(window));
