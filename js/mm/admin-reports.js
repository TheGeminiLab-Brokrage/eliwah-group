/* ------------------------------------------------------------------
   Main Marks — THE ADMIN'S REPORTS (build 218).
   Muhanad, 28 Nov 2026: "the admin account should be able to generate a
   reporte for every brokrage company and have its whole history the
   reports should be available also fo the most requested units ( special
   requests ) any type of reporting should be easily done from this account
   even the most requested payment plans"; "total orientations and worksops
   done ... per team and per agent". Agreed on a preview, with his notes:
   no target is shown; a report says what HAPPENED (offers sent to brokers),
   never what a client asked; the plans report is here and the Plans tab
   stays for editing; the PDF is the manager tab's own (js/report.js).

   One page, one choice: what it is about. A report opens on the screen
   with its dates on top and PDF and Excel under its headline.

   ONE MODEL, THREE FACES. Each report is built once, as figures, rows and
   sections; the screen, the PDF (js/report.js) and the Excel (js/xlsx.js)
   are drawn from it, so they cannot disagree. The rows are the Analysis
   tab's own (js/admin-analysis.js), read from the store.

   THE RULES ARE TEAM PULSE'S: a special request is an offer to a company,
   a broadcast an offer to none; a split contract is half each; an
   orientation is followed when its company sent that team a request within
   7 business days, a workshop when a meeting followed within 14 (Friday is
   the day off), as followed() in js/manager.js says it.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  var MM = root.MM;

  MM.adminReports = function (X) {
    var t = MM.t, esc = X.esc, nm = X.nm, AR = MM.isArabic, $ = X.$, A = X.an();
    var S = { key: null, arg: '', per: 'month', from: '', to: '', uby: 'unit', vby: 'team', pt: 'all', stack: [], tab: 'home', lp: null, ls: null };
    var PS = [['today', t('Today'), 0], ['week', t('7 days'), 6], ['month', t('30 days'), 29], ['all', t('All time'), null], ['own', t('Dates')]];
    var PAL = A.PAL, P = { black: PAL.black, green: PAL.green, light: PAL.light, orange: PAL.orange };
    function n2(list, f) { var c = 0; list.forEach(function (e) { if (f(e)) c++; }); return c; }
    function keys(o) { return Object.keys(o); }
    function co(id) { var c = X.companies().filter(function (x) { return x.id === id; })[0]; return c ? c.name : id ? t('a company no longer listed') : ''; }
    function pn(id) { var p = X.person(id); return p ? p.name : ''; }
    function tmOf(id) { var p = X.person(id); return p ? X.team(p.team_id) : null; }
    function tl(tm) { return tm ? X.teamLabel(tm) : ''; }
    /* build 47: one agent's entries, manager by manager, the newest first; the company's too (who was over each agent that day) */
    function byManager(list, pid) {
      var z = {}; list.forEach(function (e) { var k = A.managerOf(e, pid) || '-'; (z[k] = z[k] || []).push(e); });
      return keys(z).map(function (k) { var l = z[k].slice().sort(newest); return { id: k, name: k === '-' ? '' : pn(k), l: l, x: A.tally(l, pid || null), span: l[l.length - 1].on_date === l[0].on_date ? day(l[0].on_date) : day(l[l.length - 1].on_date) + (AR ? ' إلى ' : ' – ') + day(l[0].on_date) }; }).sort(function (p, q) { return p.l[0].on_date < q.l[0].on_date ? 1 : p.l[0].on_date > q.l[0].on_date ? -1 : 0; });
    }
    function withM(g) { return g.name ? t('With {name}', { name: g.name }) : t('With no manager'); }
    function dirOf(tm) { var d = tm && X.person(tm.director_id); return d ? d.name : t('No director yet'); }
    function day(s) { return X.dayText(s); }
    function dateOf(s, m) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], Math.floor((m || 0) / 60), (m || 0) % 60); }
    function hm(m) { return ('0' + Math.floor((m || 0) / 60)).slice(-2) + ':' + ('0' + (m || 0) % 60).slice(-2); }
    function egp(v) { return t('EGP {n}', { n: A.short(v) }); }
    /* a number and its word, in both languages: the Arabic keeps the number after the word */
    var W = { orientation: [t('1 orientation'), '{n} orientations'], workshop: [t('1 workshop'), '{n} workshops'], visit: [t('1 visit'), '{n} visits'], company: [t('1 company'), '{n} companies'], request: [t('1 request'), '{n} requests'], time: [t('1 time'), '{n} times'], contract: [t('1 contract'), '{n} contracts'], entry: [t('1 entry'), '{n} entries'], change: [t('1 change'), '{n} changes'], search: [t('1 search'), '{n} searches'], meeting: [t('1 meeting'), '{n} meetings'] };
    /* t('{n} orientations') t('{n} workshops') t('{n} visits') t('{n} companies') t('{n} requests') t('{n} times') t('{n} contracts') t('{n} entries') t('{n} changes') t('{n} searches') t('{n} meetings') */
    function many(n, w) { return n === 1 ? W[w][0] : t(W[w][1], { n: n }); }

    /* ---- the dates ---- */
    function range() {
      var p = PS.filter(function (x) { return x[0] === S.per; })[0], to = A.back(0), ev = A.events() || [];
      if (S.per === 'own') return { from: S.from, to: S.to };
      if (S.per === 'all') return { from: ev.length ? ev[0].on_date : to, to: to, all: true };
      return { from: A.back(p[2]), to: to };
    }
    function before(r) { var f = (A.events() || [])[0]; return r.all || !f ? null : A.before(r); }
    function rText(r) { return r.all ? t('All time') : A.rangeText(r); }
    function seg(items, at, was, attr) { return '<div class="seg186 adm-seg" role="group" style="grid-template-columns:repeat(' + items.length + ',1fr);--n:' + items.length + '"><span class="pill186" style="--n:' + items.length + ';--a:' + was + ';--b:' + at + '"></span>' + items.map(function (x, i) { return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (i === at) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
    function at(list, k) { return list.map(function (x) { return x[0]; }).indexOf(k); }

    /* ---- what else a report reads, each once until an entry changes ---- */
    var got = {};
    function once(k, f) { if (!got[k]) got[k] = { v: null }; if (!got[k].p) got[k].p = f().then(function (v) { got[k].v = v; return v; }, function (e) { delete got[k]; throw e; }); return got[k].p; }
    function have(k) { return got[k] && got[k].v; }
    function need(key) {
      var l = [];
      if (/units|plans|company|unitOne/.test(key)) l.push(once('units', X.unitsRead));
      if (/plans|company/.test(key)) l.push(once('sends', function () { return X.getAll('/rest/v1/mm_offer_sends?select=event_id,offer_key&offer_key=not.is.null&order=client_ref.asc'); }));
      if (key === 'search') l.push(once('searches', function () { return X.getAll('/rest/v1/mm_searches?select=id,person_id,team_id,on_date,line,criteria,found,times&order=id.asc'); }));
      if (key === 'corr' || key === 'undo') l.push(once('corr', function () {
        return Promise.all([X.getAll('/rest/v1/mm_audit?select=id,at,by_id,action,detail&action=in.(edit,restore,remove,take_back)&order=id.desc'), X.getAll('/rest/v1/mm_audit?select=id,at,by_id,action,detail&action=eq.record&' + encodeURIComponent('detail->>added') + '=eq.true&order=id.desc')]).then(function (a) { return a[0].concat(a[1]).sort(function (x, y) { return x.at < y.at ? 1 : -1; }); });
      }));
      if (key === 'company') l.push(once('co:' + S.arg, function () { return X.getAll('/rest/v1/mm_audit?select=id,at,by_id,action,detail&action=in.(add_company,set_company,approve_company,merge_company,set_company_agents,propose_company)&or=(' + encodeURIComponent('detail->>id') + '.eq.' + S.arg + ',' + encodeURIComponent('detail->>into') + '.eq.' + S.arg + ')&order=id.desc'); }));
      return Promise.all(l);
    }

    /* ---- the figures ---- */
    function parts(e) { return String(e.offer_key || e.unit_code || '').split('+').filter(Boolean).map(function (p) { var i = p.indexOf(':'); return i < 0 ? { c: p, p: '' } : { c: p.slice(0, i), p: p.slice(i + 1) }; }); }
    function special(e) { return e.kind === 'offer' && !!e.company_id; }
    function visit(e) { return e.kind === 'orientation' || e.kind === 'workshop'; }
    function newest(a, b) { return a.on_date < b.on_date ? 1 : a.on_date > b.on_date ? -1 : (b.at_min || 0) - (a.at_min || 0); }
    function sum(list, team, who) { return A.tally(list, who, team).value; }
    var UM = null, UMl = null;
    /* build 221: a unit that has left the sheet is read from the offers that carried it, as it was at the last send */
    var FM = null, FMe = null;
    function past(c) {
      var ev = A.events() || [];
      /* build 226: figure by figure, the newest that was written (an offer the admin dates in the past has no price) */
      if (FMe !== ev) { FMe = ev; FM = {}; ev.slice().sort(function (a, b) { return newest(b, a); }).forEach(function (e) { (Array.isArray(e.facts) ? e.facts : []).forEach(function (x) { if (!x || !x.c) return; var o = FM[x.c] || { p: '', u: {} }; FM[x.c] = { c: x.c, p: x.t || e.product || o.p, gone: true, u: { code: x.c, building: x.b || o.u.building || '', floor: x.f || o.u.floor || '', area: x.a || o.u.area || null, listPrice: x.v || o.u.listPrice || null, status: '', sellable: false } }; }); }); }
      return FM[c] || null;
    }
    function unit(c) { var l = have('units') || []; if (UMl !== l) { UMl = l; UM = {}; l.forEach(function (x) { UM[x.c] = x; }); } return UM[c] || past(c); }
    function floorT(x) { var f = x.u.floor && MM.inventory.floorId(x.u.floor); return f ? (f === 'street' ? t('Street level') : MM.tx.floorShort(f, x.u.floor)) : ''; }
    function unitLine(c) { var x = unit(c); return x ? [t(x.p), floorT(x), x.u.area ? t('{n} m²', { n: x.u.area }) : ''].filter(Boolean).join(' · ') : ''; }
    function unitState(c) {
      var ev = A.events(), x = unit(c);
      if (ev.some(function (e) { return e.kind === 'contract' && e.unit_code === c; })) return ['sold', t('Contract')];
      if (ev.some(function (e) { return e.kind === 'reservation' && !e.ended && e.unit_code === c; })) return ['held', t('Reserved')];
      return x && !x.gone ? (x.u.sellable ? ['free', t('Available')] : ['other', t(x.u.status || 'Not available')]) : ['gone', ''];
    }
    function size(a) { a = Number(a || 0); return !a ? '' : a <= 60 ? t('Up to 60 m²') : a <= 80 ? t('61–80 m²') : a <= 100 ? t('81–100 m²') : a <= 150 ? t('101–150 m²') : t('Over 150 m²'); }
    function planT(id, d, y) { return MM.contractPlan.text(id, d, y); }
    function bizDays(a, b) { var n = 0, d = A.shift(a, 1); while (d <= b) { if (new Date(d + 'T12:00:00').getDay() !== 5) n++; d = A.shift(d, 1); } return n; }
    /* did a visit lead anywhere: the manager page's own rule, on the team that made it */
    function led(v) {
      var ev = A.events(), tid = v.team_id, own = ev.filter(function (e) { return e.company_id === v.company_id && (e.team_id === tid || e.team2_id === tid); }), i, next, last;
      if (v.kind === 'orientation') {
        var rq = own.filter(function (e) { var p = X.person(e.person_id); return special(e) && p && p.role === 'sales'; });
        rq.forEach(function (e) { if (e.on_date < v.on_date) { if (!last || e.on_date > last) last = e.on_date; } else if (!next || e.on_date < next) next = e.on_date; });
        if (last && Math.round((dateOf(v.on_date) - dateOf(last)) / 864e5) < 14) return false;
        return !!next && bizDays(v.on_date, next) <= 7;
      }
      own.forEach(function (e) { if (e.kind === 'meeting' && e.on_date >= v.on_date && (!next || e.on_date < next)) next = e.on_date; });
      return !!next && bizDays(v.on_date, next) <= 14;
    }
    function vsT(now, was, money) {
      if (was == null) return '';
      var d = now - was; if (!d) return t('The same as the time before');
      return (d > 0 ? '▲ ' : '▼ ') + t(d > 0 ? '{n} more than the time before' : '{n} less than the time before', { n: money ? egp(Math.abs(d)) : Math.abs(d) });
    }
    function entryTable(title, list, noCo) {
      var cols = [{ h: t('When'), w: 20, type: 'datetime' }, { h: t('What'), w: 20 }].concat(noCo ? [] : [{ h: t('Brokerage company'), w: 24 }]).concat([{ h: t('Sales agent'), w: 22 }, { h: t('Units, plans'), w: 34, wrap: true }, { h: t('Price, EGP'), w: 15, type: 'money' }]);
      return { title: title, cols: cols, rows: list.map(function (e) {
        var u = e.kind === 'offer' ? parts(e).map(function (x) { return x.c + (x.p ? ' (' + planT(x.p) + ')' : ''); }).join(AR ? '، ' : ', ') : (e.unit_code || '') + (e.plan ? ' (' + planT(e.plan, e.plan_down, e.plan_years) + ')' : '');
        return [dateOf(e.on_date, e.at_min), A.KIND[A.kindOf(e)]].concat(noCo ? [] : [co(e.company_id)]).concat([pn(e.person_id) + (e.person2_id ? ' + ' + pn(e.person2_id) : ''), u, /contract|reserv/.test(e.kind) && e.value ? Number(e.value) : '']);
      }) };
    }
    function model(key, arg) {
      var all = A.events(), r = range(), b = before(r), L = all.filter(function (e) { return A.inR(e, r); }), BL = b && all.filter(function (e) { return A.inR(e, b); }), rq = L.filter(special), m = { key: key, arg: arg, r: r, blocks: [], secs: [], tiles: [], title: '', dates: true, where: [t('Admin'), t('Reports')] };
      var sec = function (o) { o.notes = o.notes || []; o.text = o.text || []; o.charts = o.charts || []; o.tables = (o.tables || []).map(A.cap); o.where = o.where || (m.title.length > 18 ? [t('Admin'), t('Reports')] : [t('Admin'), t('Reports'), m.title]); m.secs.push(o); };
      var mine = function (e, id) { return e.person_id === id || e.person2_id === id; }, teamE = function (e, id) { return e.team_id === id || e.team2_id === id; };

      if (key === 'visits' || key === 'visitsOne') {
        var isT = key === 'visitsOne' && !!X.team(arg), f1 = key === 'visits' ? function () { return true; } : isT ? function (e) { return teamE(e, arg); } : function (e) { return mine(e, arg); };
        var V = L.filter(visit).filter(f1).sort(newest), o = n2(V, function (e) { return e.kind === 'orientation'; }), w = V.length - o, cs = {}, ok = {}, good = 0;
        V.forEach(function (e) { cs[e.company_id] = (cs[e.company_id] || 0) + 1; ok[e.id] = led(e); if (ok[e.id]) good++; });
        m.kind = t('Orientations and workshops'); m.title = key === 'visits' ? t('Orientations and workshops') : isT ? tl(X.team(arg)) : pn(arg); m.back = key === 'visitsOne' ? t('Orientations and workshops') : '';
        m.big = many(o, 'orientation') + (AR ? '، ' : ', ') + many(w, 'workshop'); m.line = t('Companies visited: {n}', { n: keys(cs).length }) + (key === 'visitsOne' ? ' · ' + (isT ? dirOf(X.team(arg)) : tl(tmOf(arg))) : ''); m.none = !V.length;
        m.vs = BL ? vsT(V.length, BL.filter(visit).filter(f1).length) : '';
        var weeks = Math.max(1, A.span(r.from, r.to) / 7);
        m.tiles = [[t('Orientations'), o], [t('Workshops'), w], [t('A week, on average'), String(Math.round(V.length / weeks * 10) / 10), 'text'], [t('Led to a request or a meeting'), t('{a} of {b}', { a: good, b: V.length }), 'text']];
        var line = function (name, sub, list, go) { var oo = n2(list, function (e) { return e.kind === 'orientation'; }), g = n2(list, function (e) { return ok[e.id]; }), cc = {}; list.forEach(function (e) { cc[e.company_id] = 1; }); return { nm: name, who: sub, sub: many(oo, 'orientation') + ' · ' + many(list.length - oo, 'workshop'), v: list.length, s: t('visits'), n: list.length, o: oo, w: list.length - oo, ledN: g, c: keys(cc).length, go: go }; };
        var sorted = function (x) { x.sort(function (p, q) { return q.n - p.n; }); var top = x[0] && x[0].n || 1; x.forEach(function (y) { y.pct = y.n / top; }); return x; };
        var teams = sorted((key === 'visits' ? X.teams() : []).map(function (tm) { return line(tl(tm), dirOf(tm), V.filter(function (e) { return teamE(e, tm.id); }), 'visitsOne:' + tm.id); }));
        var ags = sorted(X.people().filter(function (p) { return p.role === 'sales' && (p.active || V.some(function (e) { return mine(e, p.id); })) && (key === 'visits' || (isT && (p.team_id === arg || A.mates(arg, V).indexOf(p) !== -1))); }).map(function (p) { return line(p.name, tl(X.team(p.team_id)), isT ? A.inTeam(V, p.id, arg) : V.filter(function (e) { return mine(e, p.id); }), 'visitsOne:' + p.id); }));
        var cos = sorted(keys(cs).map(function (id) { return line(co(id), '', V.filter(function (e) { return e.company_id === id; }), 'company:' + id); }));
        if (key === 'visits') {
          m.seg2 = [['team', t('Team')], ['agent', t('Sales agent')], ['company', t('Company')]];
          m.blocks.push(S.vby === 'team' ? { h: t('Per team'), rows: teams } : S.vby === 'agent' ? { h: t('Per sales agent'), rows: ags } : { h: t('Per company'), rows: cos });
          if (S.vby === 'company') m.blocks.push({ h: t('Not visited in these dates'), rows: A.listed().filter(function (c) { return !cs[c.id]; }).map(function (c) { return { nm: c.name, v: '', go: 'company:' + c.id }; }) });
        } else { if (isT) m.blocks.push({ h: t('Per sales agent'), rows: ags }); m.blocks.push({ h: t('Companies'), rows: cos }); }
        m.blocks.push({ h: t('Every visit'), ev: V });
        m.answer = t('{a} and {b}, at {c}.', { a: many(o, 'orientation'), b: many(w, 'workshop'), c: many(keys(cs).length, 'company') });
        var how = [t('An orientation led to a request when its company sent that team a request within 7 business days; a workshop led to a meeting when one followed within 14. Friday is not counted.')];
        var vt = function (title, list, first, noC) { return { title: title, cols: [{ h: first, w: 24 }, { h: t('Orientations'), w: 11, type: 'int' }, { h: t('Workshops'), w: 11, type: 'int' }, { h: t('Visits'), w: 9, type: 'int' }].concat(noC ? [] : [{ h: t('Companies'), w: 11, type: 'int' }]).concat([{ h: t('Led to a request or a meeting'), w: 16, type: 'int' }]), rows: list.map(function (x) { return [x.nm, x.o, x.w, x.n].concat(noC ? [] : [x.c]).concat([x.ledN]); }) }; };
        var stk = function (title, list) { return { type: 'stacked', title: title, series: [{ name: t('Orientations'), color: P.black }, { name: t('Workshops'), color: P.light, ink: '#141210' }], rows: list.filter(function (x) { return x.n; }).slice(0, 14).map(function (x) { return [x.nm, [x.o, x.w]]; }) }; };
        if (teams.length) sec({ kicker: t('Teams'), title: t('Per team'), text: how, notes: [m.answer, t('{a} of {b} led to a request or a meeting.', { a: good, b: V.length })], charts: V.length ? [stk(t('Visits, by team'), teams)] : [], tables: [vt(t('Per team'), teams, t('Team'))] });
        if (ags.length) { var zero = ags.filter(function (x) { return !x.n; }).map(function (x) { return x.nm; }); sec({ kicker: t('Sales agents'), title: t('Per sales agent'), text: how, notes: zero.length ? [t('No visit in these dates: {names}.', { names: zero.slice(0, 12).join(', ') + (zero.length > 12 ? ' ' + t('and {n} more', { n: zero.length - 12 }) : '') })] : [m.answer], charts: V.length ? [stk(t('Visits, by sales agent'), ags)] : [], tables: [vt(t('Per sales agent'), ags, t('Sales agent'))] }); }
        sec({ kicker: t('Companies'), title: t('Per company'), text: how, notes: key === 'visits' ? [t('{a} of {b} listed companies were visited.', { a: keys(cs).length, b: A.listed().length })] : [], tables: [vt(t('Per company'), cos, t('Brokerage company'), true)] });
        sec({ kicker: t('The record'), title: t('Every visit'), text: [t('Every row, the newest first.')], tables: [{ title: t('Every visit'), cols: [{ h: t('When'), w: 20, type: 'datetime' }, { h: t('What'), w: 14 }, { h: t('Brokerage company'), w: 26 }, { h: t('Who went'), w: 22 }, { h: t('Also went'), w: 20 }, { h: t('Team'), w: 22 }, { h: t('What followed'), w: 18 }], rows: V.map(function (e) { return [dateOf(e.on_date, e.at_min), A.KIND[e.kind], co(e.company_id), pn(e.person_id), pn(e.person2_id), tl(X.team(e.team_id)), ok[e.id] ? (e.kind === 'orientation' ? t('A request') : t('A meeting')) : '']; }) }] });
      }

      else if (key === 'units') {
        var g = {}, sent = {}, total = 0;
        rq.forEach(function (e) {
          var seen = {};
          parts(e).forEach(function (x) {
            var u = unit(x.c), k = S.uby === 'unit' ? x.c : S.uby === 'type' ? t(u ? u.p : e.product || 'Other') : S.uby === 'floor' ? (u ? floorT(u) : '') : size(u ? u.u.area : parts(e).length === 1 ? e.area : 0);
            sent[x.c] = 1; total++;
            if (!k) return;
            var q = g[k] = g[k] || { k: k, n: 0, co: {} }; if (!seen[k]) { q.n++; seen[k] = 1; } q.co[e.company_id] = 1;
          });
        });
        var list = keys(g).map(function (k) { return g[k]; }).sort(function (p, q) { return keys(q.co).length - keys(p.co).length || q.n - p.n || (p.k < q.k ? -1 : 1); }), mx = list[0] ? keys(list[0].co).length : 1;
        m.title = t('Most requested units'); m.kind = t('Special requests'); m.seg = [['unit', t('Unit')], ['type', t('Type')], ['floor', t('Floor')], ['size', t('Size')]]; m.none = !list.length;
        if (list[0]) { m.big = list[0].k; m.line = [S.uby === 'unit' ? unitLine(list[0].k) : '', t('Sent to {n}', { n: many(keys(list[0].co).length, 'company') }), many(list[0].n, 'request')].filter(Boolean).join(' · '); }
        m.tiles = [[t('Special requests'), rq.length], [t('Units sent'), keys(sent).length]];
        var row = function (q) { var st = S.uby === 'unit' ? unitState(q.k) : null; return { nm: q.k, pill: st && st[1], pillc: st && st[0] === 'sold' ? 'g' : '', sub: S.uby === 'unit' ? unitLine(q.k) : '', v: keys(q.co).length, s: many(q.n, 'request'), pct: keys(q.co).length / mx, go: S.uby === 'unit' ? 'unit:' + q.k : '' }; };
        m.blocks.push({ h: t('By companies it was sent to'), rows: list.map(row) });
        m.answer = list[0] ? t('{unit} was sent to the most companies: {n}.', { unit: list[0].k, n: keys(list[0].co).length }) : t('Nothing in these dates.');
        var bycol = { unit: t('Unit'), type: t('Type'), floor: t('Floor'), size: t('Size') }[S.uby];
        sec({ kicker: t('Special requests'), title: t('By companies it was sent to'), text: [t('A special request is an offer sent to one company. A unit is ranked by how many different companies it was sent to, then by how many requests. A request of several units counts once for each of them.')], notes: [m.answer],
          charts: list.length ? [{ type: 'hbar', title: t('The first {n}, by companies', { n: Math.min(10, list.length) }), rows: list.slice(0, 10).map(function (q) { return [q.k, keys(q.co).length, many(q.n, 'request'), P.orange]; }) }] : [],
          tables: [{ title: m.title, cols: [{ h: '#', w: 5, type: 'int' }, { h: bycol, w: 16 }].concat(S.uby === 'unit' ? [{ h: t('Details'), w: 30 }, { h: t('Today'), w: 14 }] : []).concat([{ h: t('Companies'), w: 12, type: 'int' }, { h: t('Requests'), w: 12, type: 'int' }]), rows: list.map(function (q, i) { return [i + 1, q.k].concat(S.uby === 'unit' ? [unitLine(q.k), unitState(q.k)[1]] : []).concat([keys(q.co).length, q.n]); }) }] });
        if (S.uby === 'unit') {
          var notRes = list.filter(function (q) { return unitState(q.k)[0] === 'free' && keys(q.co).length >= 3; }), never = (have('units') || []).filter(function (x) { return x.u.sellable && !sent[x.c]; });
          m.blocks.push({ h: t('Sent to 3 companies or more, not reserved'), rows: notRes.map(function (q) { return { nm: q.k, sub: unitLine(q.k), v: keys(q.co).length, s: t('companies'), go: 'unit:' + q.k }; }) });
          m.blocks.push({ h: t('Available, not sent in these dates'), rows: never.map(function (x) { return { nm: x.c, sub: unitLine(x.c), v: A.short(x.u.listPrice), s: 'EGP' }; }) });
          if (notRes.length) sec({ kicker: t('Worth a look'), title: t('Sent to 3 companies or more, not reserved'), text: [t('Available units that went to three different companies or more in these dates, and have no reservation.')], tables: [{ title: t('Sent, not reserved'), cols: [{ h: t('Unit'), w: 14 }, { h: t('Details'), w: 34 }, { h: t('Companies'), w: 12, type: 'int' }, { h: t('Requests'), w: 12, type: 'int' }], rows: notRes.map(function (q) { return [q.k, unitLine(q.k), keys(q.co).length, q.n]; }) }] });
          if (never.length) sec({ kicker: t('Worth a look'), title: t('Available, not sent in these dates'), text: [t('Available units no special request carried in these dates.')], tables: [{ title: t('Not sent'), cols: [{ h: t('Unit'), w: 14 }, { h: t('Details'), w: 34 }, { h: t('Price, EGP'), w: 18, type: 'money' }], rows: never.map(function (x) { return [x.c, unitLine(x.c), Number(x.u.listPrice || 0)]; }) }] });
        }
      }

      else if (key === 'plans') {
        var pl = {}, extra = {}, inT = function (c, e) { var u = unit(c), p = u ? u.p : e && e.product; return S.pt === 'all' || p === S.pt; };
        (have('sends') || []).forEach(function (s) { (extra[s.event_id] = extra[s.event_id] || []).push(s.offer_key); });
        var P0 = function (id) { return pl[id] = pl[id] || { id: id, n: 0, co: {}, c: 0, v: 0 }; };
        MM.contractPlan.list().forEach(function (p) { P0(p.id); });
        rq.forEach(function (e) {
          var seen = {};
          [e.offer_key].concat(extra[e.id] || []).forEach(function (k) { parts({ offer_key: k }).forEach(function (x) { if (!x.p || seen[x.c + x.p] || !inT(x.c, e)) return; seen[x.c + x.p] = 1; var q = P0(x.p); q.n++; q.co[e.company_id] = 1; }); });
        });
        L.forEach(function (e) { if (e.kind === 'contract' && e.plan && inT(e.unit_code, e)) { var q = P0(e.plan); q.c++; q.v += Number(e.value || 0); } });
        var pls = keys(pl).map(function (k) { return pl[k]; }).sort(function (p, q) { return q.n - p.n || q.c - p.c; }), tot = pls.reduce(function (s, x) { return s + x.n; }, 0), sg = pls.reduce(function (s, x) { return s + x.c; }, 0), top = pls[0] || { n: 0 };
        m.title = t('Most requested payment plans'); m.kind = t('Special requests'); m.none = !tot && !sg;
        m.chips = [['all', t('All')], ['Clinics', t('Clinics')], ['Offices', t('Offices')], ['The Fourth', 'The Fourth'], ['Commercial', t('Commercial')]];
        if (!m.none) { m.big = planT(top.id); m.line = t('Sent {a} to {b}', { a: many(top.n, 'time'), b: many(keys(top.co || {}).length, 'company') }) + ' · ' + t('signed: {n}', { n: top.c }); }
        m.tiles = [[t('Plans sent'), tot], [t('Contracts'), sg]];
        m.blocks.push({ h: t('Sent and signed'), rows: pls.map(function (x) { return { nm: planT(x.id), sub: many(keys(x.co).length, 'company') + ' · ' + t('signed: {n}', { n: x.c }), v: x.n, s: t('sent'), pct: top.n ? x.n / top.n : 0, g: top.n ? Math.min(x.c, x.n) / top.n : 0 }; }) });
        m.blocks.push({ h: t('Sent, not signed in these dates'), rows: pls.filter(function (x) { return x.n && !x.c; }).map(function (x) { return { nm: planT(x.id), v: x.n, s: t('sent') }; }) });
        m.answer = m.none ? t('Nothing in these dates.') : t('{plan} was sent the most: {n}.', { plan: planT(top.id), n: many(top.n, 'time') });
        sec({ kicker: t('Special requests'), title: t('Sent and signed'), text: [t('How often each payment plan went out in an offer to a company. A request that carried two plans counts for both, and a second plan sent within ten minutes is counted too. Signed is the contracts of these dates on that plan.')], notes: [m.answer, t('{n} contracts in these dates.', { n: sg })],
          charts: tot ? [{ type: 'hbar', title: t('Plans sent'), rows: pls.filter(function (x) { return x.n; }).slice(0, 10).map(function (x) { return [planT(x.id), x.n, t('signed: {n}', { n: x.c }), P.orange]; }) }] : [],
          tables: [{ title: m.title, cols: [{ h: t('Payment plan'), w: 38 }, { h: t('Sent'), w: 10, type: 'int' }, { h: t('Companies'), w: 12, type: 'int' }, { h: t('Signed'), w: 10, type: 'int' }, { h: t('Sales, EGP'), w: 18, type: 'money' }], rows: pls.map(function (x) { return [planT(x.id), x.n, keys(x.co).length, x.c, x.v]; }) }] });
      }

      else if (key === 'search') {
        var Q = (have('searches') || []).filter(function (x) { return A.inR(x, r); }), tim = function (l) { return l.reduce(function (s, x) { return s + x.times; }, 0); }, none = Q.filter(function (x) { return !x.found; });
        /* ROUND 1 (24 Dec 2026): in words. On this page CONFIG is Main Marks' shape with no lines in it, so the report printed the
           codes ("commercial · e40"). Eliwah's own projects are in ELI_CONFIG; the sizes are the finder's (js/finder.js). */
        var lineOf = function (id, pid) { var o = null; ((root.ELI_CONFIG || {}).projects || []).forEach(function (p) { if (p.id === pid) (p.lines || []).forEach(function (l) { if (l.id === id) o = { id: l.id, name: p.name + ' · ' + t(l.name) }; }); }); return o; };
        var SIZES = { e20: [0, 20], e30: [21, 30], e40: [31, 40], e60: [41, 60], b80: [61, 80], b100: [81, 100], b120: [101, 120], b150: [121, 150], b200: [151, 200], b300: [201, 300], bmax: [300, 0] };
        var sizeOf = function (s) { var z = SIZES[s]; return z ? (!z[0] ? t('Up to {n} m²', { n: z[1] }) : !z[1] ? t('Over {n} m²', { n: z[0] }) : t('{a}–{b} m²', { a: z[0], b: z[1] })) : /^a\d/.test(s) ? t('{n} m²', { n: s.slice(1) }) : s; };
        var floorOf = function (f) { return f === 'ground' ? t('Ground floor') : f === 'lower' ? t('Lower ground floor') : /^f\d+$/.test(f) ? t('Floor {n}', { n: f.slice(1) }) : f; };
        var lab = function (x) {
          var l = lineOf(x.line, x.project), c = x.criteria || {}, fl = {}, o = [l ? l.name : x.line];
          (c.sizes || []).forEach(function (s) { o.push(sizeOf(s)); });
          (c.floors || []).forEach(function (f) { o.push(floorOf(f)); });
          if (c.max && c.min) o.push(t('from {a} to {b}', { a: egp(c.min), b: egp(c.max) })); else if (c.max) o.push(t('up to {v}', { v: egp(c.max) })); else if (c.min) o.push(t('over {v}', { v: egp(c.min) }));
          if (c.cash != null) o.push(t('{v} down', { v: egp(c.cash) })); if (c.quarter != null) o.push(t('{v} a quarter', { v: egp(c.quarter) }));
          keys(c.facets || {}).forEach(function (f) { var F = (fl.facets || []).filter(function (y) { return y.id === f; })[0]; c.facets[f].forEach(function (v) { var op = F && F.options.filter(function (y) { return y.id === v; })[0]; o.push(op ? t(op.label) : v); }); });
          return (AR ? String.fromCharCode(8207) : '') + o.join(' · ');
        };
        var grp = function (l, f) { var z = {}; l.forEach(function (x) { var k = f(x); (Array.isArray(k) ? k : [k]).forEach(function (kk) { if (kk) z[kk] = (z[kk] || 0) + x.times; }); }); return keys(z).map(function (k) { return { k: k, n: z[k] }; }).sort(function (p, q) { return q.n - p.n; }); };
        var rows = function (l) { return l.map(function (x) { return { nm: x.k, v: x.n, s: x.n === 1 ? t('search') : t('searches'), pct: x.n / l[0].n }; }); };
        m.title = t('Searches in Find a unit'); m.kind = t('Searches'); m.none = !Q.length; m.big = t('{a} of {b}', { a: tim(none), b: tim(Q) }); m.line = t('searches had no available unit that fits'); m.tiles = [[t('Searches'), tim(Q)], [t('No unit fits'), tim(none)]];
        var miss = grp(none, lab), allg = grp(Q, lab), ln = grp(Q, function (x) { var l = lineOf(x.line, x.project); return l ? l.name : x.line; }), sz = grp(Q, function (x) { return (x.criteria.sizes || []).map(sizeOf); }), who = grp(Q, function (x) { return pn(x.person_id); });
        m.blocks.push({ h: t('No unit fits'), rows: rows(miss) }, { h: t('Every search'), rows: rows(allg) }, { h: t('By line'), rows: rows(ln) }, { h: t('By size'), rows: rows(sz) }, { h: t('By sales agent'), rows: rows(who) });
        m.answer = t('{a} of {b} searches had no available unit that fits.', { a: tim(none), b: tim(Q) });
        var tb = function (title, l, h) { return { title: title, cols: [{ h: h, w: 50 }, { h: t('Searches'), w: 14, type: 'int' }], rows: l.map(function (x) { return [x.k, x.n]; }) }; };
        var hs = [t('What sales agents looked for in Find a unit. A search is counted once it stood still for five seconds. No unit fits means no available unit answered it that day.')];
        sec({ kicker: t('Searches'), title: t('No unit fits'), text: hs, notes: [m.answer], charts: miss.length ? [{ type: 'hbar', title: t('No unit fits'), rows: miss.slice(0, 10).map(function (x) { return [x.k, x.n, '', P.orange]; }) }] : [], tables: [tb(t('No unit fits'), miss, t('Search'))] });
        sec({ kicker: t('Searches'), title: t('Every search'), text: hs, tables: [tb(t('Every search'), allg, t('Search'))] });
        sec({ kicker: t('Searches'), title: t('By line, size and sales agent'), text: hs, tables: [tb(t('By line'), ln, t('Line')), tb(t('By size'), sz, t('Size')), tb(t('By sales agent'), who, t('Sales agent'))] });
      }

      else if (key === 'company') {
        var C = L.filter(function (e) { return e.company_id === arg; }).sort(newest), cr = C.filter(special), ct = C.filter(function (e) { return e.kind === 'contract'; }), nn = A.tally(C, null, null, true), un = {}, pp = {}, wh = {}, ex = {}, info = X.companies().filter(function (x) { return x.id === arg; })[0];
        (have('sends') || []).forEach(function (s) { (ex[s.event_id] = ex[s.event_id] || []).push(s.offer_key); });
        C.forEach(function (e) { var mg = A.managerOf(e), k = e.person_id + '|' + (mg || ''); wh[k] = wh[k] || { n: 0, r: 0, p: e.person_id, m: mg }; wh[k].n++; if (special(e)) wh[k].r++; });
        var under = function (k) { return wh[k].m && wh[k].m !== wh[k].p ? withM({ name: pn(wh[k].m) }) : tl(tmOf(wh[k].p)); };   /* build 47 */
        cr.forEach(function (e) { var s1 = {}, s2 = {}; [e.offer_key || e.unit_code].concat(ex[e.id] || []).forEach(function (k) { parts({ offer_key: k }).forEach(function (x) { if (!s1[x.c]) { s1[x.c] = 1; un[x.c] = (un[x.c] || 0) + 1; } if (x.p && !s2[x.c + x.p]) { s2[x.c + x.p] = 1; pp[x.p] = (pp[x.p] || 0) + 1; } }); }); });
        var by = function (o, f) { return keys(o).sort(function (p, q) { return f(o[q]) - f(o[p]); }); }, id1 = function (x) { return x; };
        m.title = co(arg); m.kind = t('Brokerage company'); m.where = [t('Admin'), t('Companies'), m.title]; m.none = !C.length && !(have('co:' + arg) || []).length;
        m.big = ct.length ? egp(nn.value) : many(cr.length, 'request'); m.line = (ct.length ? many(ct.length, 'contract') : t('No contract in these dates')) + (C[0] ? ' · ' + t('last {date}', { date: day(C[0].on_date) }) : '');
        var pt = A.parts(arg);
        m.tiles = (pt ? [[t('State today'), pt.state, 'text']] : []).concat([[t('Special requests'), nn.special], [t('Orientations'), nn.orientation], [t('Workshops'), nn.workshop], [t('Meetings'), nn.meeting], [t('Reservations'), nn.reservation], [t('Contracts'), nn.contract], [t('Cancelled reservations'), nn.cancel], [t('Sales, EGP'), nn.value, 'money']]);
        if (pt) m.blocks.push({ h: t('Requests, week by week'), html: A.bars(arg) });
        m.blocks.push({ h: t('Units sent to it'), rows: by(un, id1).map(function (k) { var st = unitState(k); return { nm: k, pill: st[1], pillc: st[0] === 'sold' ? 'g' : '', sub: unitLine(k), v: un[k], s: un[k] === 1 ? t('request') : t('requests'), go: 'unit:' + k }; }) });
        m.blocks.push({ h: t('Plans sent to it'), rows: by(pp, id1).map(function (k) { return { nm: planT(k), v: pp[k], s: t('sent') }; }) });
        m.blocks.push({ h: t('Who served it'), rows: by(wh, function (x) { return x.n; }).map(function (k) { return { nm: pn(wh[k].p), sub: under(k), v: wh[k].n, s: wh[k].n === 1 ? t('entry') : t('entries'), go: 'agent:' + wh[k].p }; }) });
        m.blocks.push({ h: t('The whole history'), ev: C, noCo: true });
        var CL = { add_company: t('Added to the list'), set_company: t('Name or status changed'), approve_company: t('Approved'), merge_company: t('A spelling of it was joined'), set_company_agents: t('Given to sales agents, or opened to all'), propose_company: t('Name sent by a sales agent') };
        /* build 226: another listed company joined into this one is said by its name */
        var own = (have('co:' + arg) || []).map(function (h) { var p = X.person(h.by_id), d = h.detail || {}; return { what: d.joined && d.into === arg ? t('{name} was joined into it', { name: d.name }) : CL[h.action] || h.action, by: p ? p.name : '', at: h.at }; }), serve = X.served(arg);
        m.blocks.push({ h: t('The company itself'), rows: [{ nm: t('Served by'), sub: serve, v: '' }].concat(info && !info.active ? [{ nm: t('Switched off'), v: '' }] : []).concat(own.map(function (x) { return { nm: x.what, sub: x.by, v: '', s: X.partAt(x.at, { day: 'numeric', month: 'short', year: 'numeric' }) }; })) });
        m.answer = ct.length ? t('{a} and {b}, worth {v}.', { a: many(cr.length, 'request'), b: many(ct.length, 'contract'), v: egp(nn.value) }) : t('{a} and {b}, no contract.', { a: many(cr.length, 'request'), b: many(nn.meeting, 'meeting') });
        /* build 220: the manager's own pages of a company: its weeks, its sales agents and the unit types */
        if (pt) pt.sections.forEach(function (x) { sec({ kicker: x.kicker, title: x.title, text: x.text, notes: x.notes, charts: x.charts, tables: x.tables, where: [t('Admin'), t('Companies'), m.title] }); });
        sec({ kicker: t('Offers'), title: t('Units sent to it'), text: [t('Every unit that went to this company in an offer, by how many requests carried it.')], notes: [m.answer], charts: keys(un).length ? [{ type: 'hbar', title: t('The first {n}, by requests', { n: Math.min(8, keys(un).length) }), rows: by(un, id1).slice(0, 8).map(function (k) { return [k, un[k], unitState(k)[1], P.orange]; }) }] : [], tables: [{ title: t('Units sent to it'), cols: [{ h: t('Unit'), w: 14 }, { h: t('Details'), w: 34 }, { h: t('Today'), w: 14 }, { h: t('Requests'), w: 12, type: 'int' }], rows: by(un, id1).map(function (k) { return [k, unitLine(k), unitState(k)[1], un[k]]; }) }, { title: t('Plans sent to it'), cols: [{ h: t('Payment plan'), w: 44 }, { h: t('Sent'), w: 12, type: 'int' }], rows: by(pp, id1).map(function (k) { return [planT(k), pp[k]]; }) }] });
        sec({ kicker: t('Sales agents'), title: t('Who served it'), text: [t('Everyone with an entry at this company in these dates.'), t('What the admin and the sales agents did with the company’s name, the newest first.')], notes: [t('Served by: {names}', { names: serve })], tables: [{ title: t('Who served it'), cols: [{ h: t('Sales agent'), w: 26 }, { h: t('Manager'), w: 26 }, { h: t('Special requests'), w: 12, type: 'int' }, { h: t('Every entry'), w: 12, type: 'int' }], rows: by(wh, function (x) { return x.n; }).map(function (k) { return [pn(wh[k].p), wh[k].m ? pn(wh[k].m) : tl(tmOf(wh[k].p)), wh[k].r, wh[k].n]; }) }].concat(own.length ? [{ title: t('On the list'), cols: [{ h: t('When'), w: 20, type: 'datetime' }, { h: t('What'), w: 34 }, { h: t('By'), w: 26 }], rows: own.map(function (x) { return [new Date(x.at), x.what, x.by]; }) }] : []) });
        var hist = entryTable(t('The whole history'), C, true); hist.whole = true;
        sec({ kicker: t('The record'), title: t('The whole history'), text: [t('Every row, the newest first.')], notes: [t('{n} in these dates.', { n: many(C.length, 'entry') })], tables: [hist] });
      }

      else if (key === 'agent') {
        var T = !!X.team(arg), af = function (e) { return T ? teamE(e, arg) : mine(e, arg); }, E = L.filter(af).sort(newest), z = A.tally(E, T ? null : arg, T ? arg : null), zb = BL && A.tally(BL.filter(af), T ? null : arg, T ? arg : null), ccs = {};
        E.forEach(function (e) { if (e.company_id) ccs[e.company_id] = (ccs[e.company_id] || 0) + 1; });
        m.title = T ? tl(X.team(arg)) : pn(arg); m.kind = T ? t('Team') : t('Sales agent'); m.none = !E.length;
        m.big = egp(z.value); m.line = many(z.contract, 'contract') + ' · ' + (T ? dirOf(X.team(arg)) : tl(tmOf(arg))); m.vs = zb ? vsT(z.value, zb.value, true) : '';
        m.tiles = [[t('Special requests'), z.special], [t('Broadcasts'), z.broadcast], [t('Orientations'), z.orientation], [t('Workshops'), z.workshop], [t('Meetings'), z.meeting], [t('Reservations'), z.reservation], [t('Contracts'), z.contract]];
        /* build 47: a team's rows are its own entries, so they add up to its total; who has left is named last */
        var MG = T ? [] : byManager(E, arg); if (MG.length < 2) MG = [];
        var mem = T ? X.people().filter(function (p) { return p.team_id === arg && p.role === 'sales' && (p.active || E.some(function (e) { return mine(e, p.id); })); }).concat(A.mates(arg, E)).map(function (p) { return { p: p, nm: p.team_id === arg ? p.name : A.elsewhere(p), x: A.tally(A.inTeam(L, p.id, arg), p.id) }; }).sort(function (p, q) { return q.x.value - p.x.value || q.x.special - p.x.special; }) : [];
        if (T) m.blocks.push({ h: t('Sales agents'), rows: mem.map(function (q) { return { nm: q.nm, sub: many(q.x.special, 'request') + ' · ' + many(q.x.orientation, 'orientation') + ' · ' + many(q.x.workshop, 'workshop') + ' · ' + many(q.x.meeting, 'meeting'), v: A.short(q.x.value), s: t('EGP sales'), go: 'agent:' + q.p.id }; }) });
        if (MG.length) m.blocks.push({ h: t('With each manager'), rows: MG.map(function (g) { return { nm: withM(g), sub: [g.span, many(g.x.special, 'request'), many(g.x.meeting, 'meeting')].concat(g.x.value ? [egp(g.x.value)] : []).join(' · '), v: g.l.length, s: g.l.length === 1 ? t('entry') : t('entries') }; }) });
        m.blocks.push({ h: t('Companies'), rows: keys(ccs).sort(function (p, q) { return ccs[q] - ccs[p]; }).map(function (k) { return { nm: co(k), v: ccs[k], s: ccs[k] === 1 ? t('entry') : t('entries'), go: 'company:' + k }; }) });
        m.blocks.push({ h: t('Every entry'), ev: E });
        m.answer = t('{a} and {b} in these dates.', { a: many(z.special, 'request'), b: many(z.contract, 'contract') });
        sec({ kicker: m.kind, title: t('What was done'), text: [t('Contracts signed in the dates. A split contract counts half for each side.')], notes: [m.answer], charts: [{ type: 'hbar', keepZero: true, title: t('From request to contract'), rows: [[t('Special requests'), z.special, '', P.black], [t('Meetings'), z.meeting, '', PAL.slate], [t('Reservations'), z.reservation, '', PAL.yellow], [t('Contracts'), z.contract, '', P.green]] }], tables: T ? [{ title: t('Sales agents'), cols: [{ h: t('Sales agent'), w: 24 }, { h: t('Special requests'), w: 11, type: 'int' }, { h: t('Broadcasts'), w: 10, type: 'int' }, { h: t('Orientations'), w: 11, type: 'int' }, { h: t('Workshops'), w: 10, type: 'int' }, { h: t('Meetings'), w: 9, type: 'int' }, { h: t('Contracts'), w: 9, type: 'int' }, { h: t('Sales, EGP'), w: 16, type: 'money' }], rows: mem.map(function (q) { var x = q.x; return [q.nm, x.special, x.broadcast, x.orientation, x.workshop, x.meeting, x.contract, x.value]; }) }] : [] });
        if (MG.length) sec({ kicker: m.kind, title: t('With each manager'), text: [t('Each entry counts for the manager of its day.')], notes: MG.map(function (g) { return withM(g) + ': ' + many(g.l.length, 'entry') + ', ' + g.span + '.'; }),
          charts: [{ type: 'stacked', title: t('Offers sent, by manager'), series: [{ name: t('Special requests'), color: P.black }, { name: t('Broadcasts'), color: P.light, ink: '#141210' }], rows: MG.map(function (g) { return [withM(g), [g.x.special, g.x.broadcast]]; }) }],
          tables: [{ title: t('With each manager'), cols: [{ h: t('Manager'), w: 24 }, { h: t('Special requests'), w: 11, type: 'int' }, { h: t('Broadcasts'), w: 10, type: 'int' }, { h: t('Visits'), w: 9, type: 'int' }, { h: t('Meetings'), w: 9, type: 'int' }, { h: t('Contracts'), w: 9, type: 'int' }, { h: t('Sales, EGP'), w: 16, type: 'money' }], rows: MG.map(function (g) { return [g.name || t('No manager'), g.x.special, g.x.broadcast, g.x.orientation + g.x.workshop, g.x.meeting, g.x.contract, g.x.value]; }) }] });
        sec({ kicker: t('Companies'), title: t('Companies'), text: [t('Every company with an entry in these dates.')], tables: [{ title: t('Companies'), cols: [{ h: t('Brokerage company'), w: 40 }, { h: t('Every entry'), w: 14, type: 'int' }], rows: keys(ccs).sort(function (p, q) { return ccs[q] - ccs[p]; }).map(function (k) { return [co(k), ccs[k]]; }) }] });
        sec({ kicker: t('The record'), title: t('Every entry'), text: [t('Every row, the newest first.')], tables: MG.length ? MG.map(function (g) { return entryTable(withM(g), g.l); }) : [entryTable(t('Every entry'), E)] });
      }

      else if (key === 'team') {
        var zt = A.tally(L), zw = BL && A.tally(BL);
        m.title = t('Team activity'); m.kind = t('Every team'); m.old = 'team'; m.none = !L.length; m.big = t('Special requests: {n}', { n: zt.special }); m.line = t('Broadcasts: {n}', { n: zt.broadcast }) + ' · ' + many(zt.meeting, 'meeting'); m.vs = zw ? vsT(zt.special, zw.special) : '';
        m.tiles = [[t('Orientations'), zt.orientation], [t('Workshops'), zt.workshop], [t('Meetings'), zt.meeting], [t('Contracts'), zt.contract], [t('Sales, EGP'), A.short(zt.value)]];
        m.blocks.push({ h: t('Teams'), rows: X.teams().map(function (tm) { return { tm: tm, x: A.tally(L, null, tm.id) }; }).sort(function (p, q) { return q.x.special - p.x.special; }).map(function (q) { return { nm: tl(q.tm), sub: many(q.x.orientation, 'orientation') + ' · ' + many(q.x.workshop, 'workshop') + ' · ' + many(q.x.meeting, 'meeting'), v: q.x.special, s: t('requests'), go: 'agent:' + q.tm.id }; }) });
        m.blocks.push({ h: t('Sales agents'), rows: X.people().filter(function (p) { return p.role === 'sales' && p.active; }).map(function (p) { return { p: p, x: A.tally(L, p.id) }; }).sort(function (p, q) { return q.x.special - p.x.special; }).map(function (q) { return { nm: q.p.name, sub: many(q.x.orientation, 'orientation') + ' · ' + many(q.x.workshop, 'workshop') + ' · ' + many(q.x.meeting, 'meeting'), v: q.x.special, s: t('requests'), go: 'agent:' + q.p.id }; }) });
      }
      else if (key === 'companies') {
        var st = A.states(r), stb = b && A.states(b, b.to);
        m.title = t('All companies'); m.kind = t('Companies'); m.old = 'companies'; m.big = t('{a} of {b}', { a: st.active.length, b: A.pool().length }); m.line = t('companies are active today: an offer was sent to them in the last two weeks'); m.vs = stb ? vsT(st.active.length, stb.active.length) : '';
        m.tiles = ['active', 'quiet', 'inactive', 'never'].map(function (k) { return [A.STATE[k], st[k].length]; });
        ['active', 'quiet', 'inactive', 'never'].forEach(function (k) { m.blocks.push({ h: A.STATE[k], rows: st[k].map(function (x) { return { nm: x.c.name, sub: x.b.last ? t('last {date}', { date: day(x.b.last) }) : '', v: k === 'never' ? '' : k === 'active' ? x.b.inR : x.b.n, s: k === 'never' ? '' : t('requests'), go: 'company:' + x.c.id }; }) }); });
      }
      else if (key === 'sales') {
        var zs = A.tally(L), zsb = BL && A.tally(BL);
        m.title = t('Sales'); m.kind = t('Results'); m.old = 'sales'; m.big = egp(zs.value); m.line = many(zs.contract, 'contract'); m.vs = zsb ? vsT(zs.value, zsb.value, true) : '';
        m.tiles = [[t('Contracts'), zs.contract], [t('Reservations'), zs.reservation], [t('Cancelled'), zs.cancel]];
        var bt = X.teams().map(function (tm) { return { tm: tm, v: A.tally(L, null, tm.id).value }; }).sort(function (p, q) { return q.v - p.v; });
        m.blocks.push({ h: t('Sales by team'), rows: bt.map(function (q) { return { nm: tl(q.tm), sub: dirOf(q.tm), v: A.short(q.v), s: t('EGP sales'), pct: bt[0].v ? q.v / bt[0].v : 0, go: 'agent:' + q.tm.id }; }) });
        m.blocks.push({ h: t('Reservations and contracts'), ev: L.filter(function (e) { return /reserv|contract|cancel/.test(e.kind); }).sort(newest) });
      }
      else if (key === 'corr') {
        var AC = { edit: t('Changed'), restore: t('Brought back'), remove: t('Removed'), take_back: t('Taken back the same day'), record: t('Added by the admin') };
        var K = (have('corr') || []).map(function (h) { var d = h.detail || {}, p = X.person(h.by_id); return { h: h, d: d, day: X.cairoDay(h.at), by: p ? p.name : '', what: AC[h.action] || h.action, title: (A.KIND[A.kindOf(d)] || '') + (parts(d).length ? ' ' + parts(d).map(function (x) { return x.c; }).join(', ') : ''), ch: h.action === 'edit' ? MM.corrected(d.changed || []) : [] }; }).filter(function (x) { return x.day >= r.from && x.day <= r.to || r.all; });
        m.title = t('All corrections'); m.kind = t('History'); m.none = !K.length; m.big = many(K.length, 'change'); m.line = t('newest first');
        m.tiles = [[t('Changed'), n2(K, function (x) { return x.h.action === 'edit'; })], [t('Removed'), n2(K, function (x) { return /remove|take/.test(x.h.action); })], [t('Added by the admin'), n2(K, function (x) { return x.h.action === 'record'; })], [t('Brought back'), n2(K, function (x) { return x.h.action === 'restore'; })]];
        m.blocks.push({ h: t('What changed'), rows: K.map(function (x) { return { nm: x.what + ' · ' + x.title, sub: [co(x.d.company_id), pn(x.d.person_id)].filter(Boolean).concat(x.ch).concat([x.d.reason ? t(x.d.reason) : '', x.by, X.whenAt(x.h.at)]).filter(Boolean).join(' · '), v: '', go: 'entry:' + x.d.id }; }) });
        m.answer = t('{n} in these dates.', { n: many(K.length, 'change') });
        sec({ kicker: t('History'), title: t('What changed'), text: [t('Every change, removal and added entry, with the old value, the new one and the reason. Nobody can edit these lines.')], notes: [m.answer], tables: [{ pdfOnly: true, title: t('What changed'), cols: [{ h: t('When'), w: 20, type: 'datetime' }, { h: t('Entry'), w: 19, wrap: true }, { h: t('What'), w: 15, wrap: true }, { h: t('Old value'), w: 30, wrap: true }, { h: t('New value'), w: 30, wrap: true }, { h: t('Reason'), w: 25, wrap: true }], rows: [].concat.apply([], K.map(function (x) { var l = x.h.action === 'edit' ? MM.corrected(x.d.changed || [], true) : [[x.what, '', '']]; return l.map(function (c) { return [new Date(x.h.at), x.title, c[0], c[1], c[2], x.d.reason ? t(x.d.reason) : '']; }); })) }, { excelOnly: true, title: t('What changed'), cols: [{ h: t('When'), w: 20, type: 'datetime' }, { h: t('By'), w: 18 }, { h: t('What'), w: 16 }, { h: t('Entry'), w: 26 }, { h: t('Brokerage company'), w: 22 }, { h: t('Sales agent'), w: 20 }, { h: t('Old value and new value'), w: 60 }, { h: t('Reason'), w: 24 }], rows: K.map(function (x) { return [new Date(x.h.at), x.by, x.what, x.title, co(x.d.company_id), pn(x.d.person_id), x.ch.join(AR ? '؛ ' : '; '), x.d.reason ? t(x.d.reason) : '']; }) }] });
      }
      else if (key === 'undo') {
        /* ELIWAH BUILD 38 (Muhanad, 21 Dec 2026: "the admin should have a report for undo entries"): every entry a sales agent, manager,
           director or the CCO undid in the dates, with who, what, which agent and company, and the reason. The admin's own removals are
           in All corrections. */
        var UK = (have('corr') || []).filter(function (h) { var p = X.person(h.by_id); return /^(remove|take_back)$/.test(h.action) && p && p.role !== 'admin'; }).map(function (h) { var d = h.detail || {}, p = X.person(h.by_id); return { h: h, d: d, day: X.cairoDay(h.at), by: p ? p.name : '', role: p ? p.role : '', title: (A.KIND[A.kindOf(d)] || '') + (parts(d).length ? ' ' + parts(d).map(function (x) { return x.c; }).join(', ') : ''), why: d.reason ? d.reason : t('taken back the same day') }; }).filter(function (x) { return x.day >= r.from && x.day <= r.to || r.all; });
        var ubp = {}; UK.forEach(function (x) { ubp[x.by] = (ubp[x.by] || 0) + 1; });
        var ubl = Object.keys(ubp).sort(function (p, q) { return ubp[q] - ubp[p] || p.localeCompare(q); });
        m.title = t('Undone entries'); m.kind = t('History'); m.none = !UK.length; m.big = many(UK.length, 'entry'); m.line = t('newest first');
        m.tiles = [[t('Undone'), UK.length], [t('By sales agents'), n2(UK, function (x) { return x.role === 'sales'; })], [t('By managers and above'), n2(UK, function (x) { return x.role !== 'sales'; })]];
        m.blocks.push({ h: t('Who undid most'), rows: ubl.map(function (b) { return { nm: b, sub: '', v: ubp[b], s: t('undone'), pct: ubp[ubl[0]] ? ubp[b] / ubp[ubl[0]] : 0 }; }) });
        m.blocks.push({ h: t('What was undone'), rows: UK.map(function (x) { return { nm: x.title, sub: [co(x.d.company_id), pn(x.d.person_id), x.by, x.why, X.whenAt(x.h.at)].filter(Boolean).join(' · '), v: '', go: 'entry:' + x.d.id }; }) });
        m.answer = t('{n} in these dates.', { n: many(UK.length, 'entry') });
        sec({ kicker: t('History'), title: t('Undone entries'), text: [t('Every entry a sales agent, manager or director undid, with the reason they gave. The admin was told of each one.')], notes: [m.answer], tables: [{ pdfOnly: true, title: t('Undone entries'), cols: [{ h: t('When'), w: 20, type: 'datetime' }, { h: t('Undone by'), w: 20, wrap: true }, { h: t('Entry'), w: 25, wrap: true }, { h: t('Reason'), w: 35, wrap: true }], rows: UK.map(function (x) { return [new Date(x.h.at), x.by, x.title, x.why]; }) }, { excelOnly: true, title: t('Undone entries'), cols: [{ h: t('When'), w: 20, type: 'datetime' }, { h: t('Undone by'), w: 20 }, { h: t('Role'), w: 16 }, { h: t('Entry'), w: 26 }, { h: t('Brokerage company'), w: 22 }, { h: t('Sales agent'), w: 20 }, { h: t('Reason'), w: 40 }], rows: UK.map(function (x) { return [new Date(x.h.at), x.by, x.role, x.title, co(x.d.company_id), pn(x.d.person_id), x.why]; }) }] });
      }
      m.blocks = m.blocks.filter(function (x) { return x.html || (x.rows || x.ev).length; });
      return m;
    }

    /* ---- the screen ---- */
    var ABOUT = [[t('Brokers'), [['visits', 'visit', t('Orientations and workshops'), t('Total, per team, per sales agent')], ['company', 'companies', t('One company'), t('Its whole history')], ['companies', 'companies', t('All companies'), t('Active, gone quiet, inactive, never asked')], ['lists', 'dl', t('Every list to download'), t('Effective, no meeting yet, new, movement, per team')]]],
      [t('Offers sent'), [['units', 'unit', t('Most requested units'), t('Units, types, floors, sizes')], ['plans', 'plans', t('Most requested payment plans'), t('Sent and signed')], ['search', 'search', t('Searches in Find a unit'), t('And those no unit fits')]]],
      [t('People'), [['team', 'people', t('Team activity'), t('Every director, team and sales agent')], ['agent', 'people', t('One team or one sales agent'), t('Everything recorded')]]],
      [t('Results'), [['sales', 'coin', t('Sales'), t('Reservations and contracts, by team and agent')], ['undo', 'history', t('Undone entries'), t('Who undid what, and why')], ['corr', 'history', t('All corrections'), t('Old value, new value, who and when')], ['inventory', 'dl', t('Inventory'), t('Available and on hold, by line and building')]]]];
    var IC = { unit: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 11h7V4M11 20v-5M15 11h5"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M9 9.5h4.5a1.8 1.8 0 0 1 0 3.6H10a1.8 1.8 0 0 0 0 3.6h5"/>', visit: '<rect x="3.5" y="4.5" width="17" height="11" rx="1.5"/><path d="M12 15.5V20M8 20h8M8 11l2.5-2.5 2 2L16 7.5"/>' };
    function icon(k) { return IC[k] ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>' : X.svg(k); }
    function backBtn(label) { return '<button class="adm-back" type="button" data-rp-back>' + (AR ? '› ' : '‹ ') + esc(label) + '</button>'; }
    function list() {
      return X.head(t('Reports'), '', backBtn(S.tab === 'analysis' ? t('Analysis') : S.tab === 'companies' ? t('Companies') : S.tab === 'people' ? t('People') : t('Home'))) + ABOUT.map(function (g) { return '<section class="card"><h2>' + g[0] + '</h2><div class="rows">' + g[1].map(function (x) { return '<button class="row ico" type="button" data-rp="' + x[0] + '"><span class="ic">' + icon(x[1]) + '</span><span class="nm">' + x[2] + '</span><span class="sub">' + x[3] + '</span></button>'; }).join('') + '</div></section>'; }).join('');
    }
    function rowH(x) {
      var T = x.go ? 'button' : 'div';
      return '<' + T + ' class="row' + (x.go ? '' : ' flat') + '"' + (x.go ? ' type="button" data-rp-go="' + esc(x.go) + '"' : '') + '><span class="nm">' + nm(x.nm) + (x.pill ? '<span class="pillg' + (x.pillc ? ' ' + x.pillc : '') + '">' + esc(x.pill) + '</span>' : '') + '</span>' + (x.sub ? '<span class="sub">' + esc(x.sub) + '</span>' : '') + (x.v !== '' && x.v != null || x.s ? '<span class="val">' + esc(x.v == null ? '' : x.v) + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span>' : '') +
        (x.pct != null ? '<span class="bar">' + (x.g ? '<i class="g" style="width:' + Math.round(x.g * 100) + '%"></i>' : '') + '<i style="width:' + (x.pct ? Math.max(1, Math.round((x.pct - (x.g || 0)) * 100)) : 0) + '%"></i></span>' : '') + '</' + T + '>';
    }
    /* a long list is drawn a part at a time as she scrolls inside its window */
    var PART = 60, lists = {}, lid = 0;
    function win(html, id) { return '<div class="win" tabindex="0"' + (id ? ' data-rpl="' + id + '"' : '') + '>' + html + '</div>'; }
    function block(x) {
      if (x.html) return '<section class="card rp"><h2>' + esc(x.h) + '</h2>' + x.html + '</section>';
      var all = x.rows || x.ev, n = all.length, id = 'l' + (++lid), inner;
      if (x.ev) { lists[id] = { ev: x.ev, noCo: x.noCo, n: Math.min(n, PART) }; inner = n > 5 ? win(X.entry().days(x.ev.slice(0, PART), function (e) { return day(e.on_date); }, X.entry().line), id) : '<div class="adm-days">' + X.entry().days(x.ev, function (e) { return day(e.on_date); }, X.entry().line) + '</div>'; }
      else { lists[id] = { rows: x.rows, n: Math.min(n, PART) }; inner = n > 5 ? '<div class="rows win" tabindex="0" data-rpl="' + id + '">' + x.rows.slice(0, PART).map(rowH).join('') + '</div>' : '<div class="rows">' + x.rows.map(rowH).join('') + '</div>'; }
      return '<section class="card rp"><h2>' + esc(x.h) + (n > 5 ? ' <em>' + n + '</em>' : '') + '</h2>' + inner + '</section>';
    }
    document.addEventListener('scroll', function (e) {
      var w = e.target, id = w && w.dataset && w.dataset.rpl, l = id && lists[id]; if (!l) return;
      var all = l.rows || l.ev; if (l.n >= all.length || w.scrollHeight - w.clientHeight - w.scrollTop > 400) return;
      if (l.rows) { w.insertAdjacentHTML('beforeend', l.rows.slice(l.n, l.n + PART).map(rowH).join('')); l.n = Math.min(all.length, l.n + PART); }
      else { l.n = Math.min(all.length, l.n + PART); var y = w.scrollTop; w.innerHTML = X.entry().days(l.ev.slice(0, l.n), function (d) { return day(d.on_date); }, X.entry().line); w.scrollTop = y; }
    }, true);
    var busyKey = null;
    function report() {
      var back = backBtn(S.stack.length && S.stack[S.stack.length - 1].key ? t('Back') : t('Reports'));
      var ready = A.events() && needReady();
      if (!ready) {
        var k = S.key + S.arg;
        if (busyKey !== k) { busyKey = k; Promise.all([A.read(), need(S.key)]).then(function () { busyKey = null; X.redraw(); }, function () { busyKey = null; var n = $('rpWait'); if (n) n.innerHTML = t('The figures could not be read. Check the connection and open the tab again.'); }); }
        return X.head(t('Reports'), '', back) + '<section class="card"><p class="note" id="rpWait">' + t('Reading the figures…') + '</p></section>';
      }
      lists = {}; var m = model(S.key, S.arg), i, h = X.head(nm(m.title), t('Showing {dates}', { dates: '<b>' + rText(m.r) + '</b>' }), back);
      i = at(PS, S.per); h += seg(PS, i, S.lp == null ? i : S.lp, 'data-rp-per'); S.lp = i;
      if (m.seg) { i = at(m.seg, S.uby); h += seg(m.seg, i, S.ls == null ? i : S.ls, 'data-rp-uby'); S.ls = i; }
      if (m.seg2) { i = at(m.seg2, S.vby); h += seg(m.seg2, i, S.ls == null ? i : S.ls, 'data-rp-vby'); S.ls = i; }
      if (m.chips) h += '<div class="chips">' + m.chips.map(function (x) { return '<button class="chip" type="button" data-rp-pt="' + x[0] + '" aria-pressed="' + (x[0] === S.pt) + '">' + x[1] + '</button>'; }).join('') + '</div>';
      h += '<section class="adm-top">' + (m.none ? '<p class="note">' + t('Nothing in these dates.') + '</p>' : '<div class="rep-big"><b>' + esc(m.big) + '</b><span>' + esc(m.line || '') + '</span>' + (m.vs ? '<span>' + esc(m.vs) + '</span>' : '') + '</div>' +
        '<div class="adm-stats' + (m.tiles.length === 3 ? '' : ' two') + '">' + m.tiles.map(function (x) { return '<div><b>' + esc(x[2] === 'money' ? A.short(x[1]) : x[1]) + '</b><span>' + esc(x[0]) + '</span></div>'; }).join('') + '</div>') +
        '<div class="rep-acts"><button class="btn" type="button" data-rp-dl="pdf">PDF</button><button class="btn ghost" type="button" data-rp-dl="xlsx">Excel</button></div></section>';
      return h + m.blocks.map(block).join('');
    }
    function needReady() { return !(/units|plans|company/.test(S.key) && !have('units')) && !(/^(plans|company)$/.test(S.key) && !have('sends')) && !(S.key === 'search' && !have('searches')) && !(/^(corr|undo)$/.test(S.key) && !have('corr')) && !(S.key === 'company' && !have('co:' + S.arg)); }
    function screen() { return S.key ? report() : list(); }

    /* ---- moving ---- */
    function open(key, arg) {
      S.stack.push({ key: S.key, arg: S.arg, per: S.per, y: root.scrollY });
      S.key = key; S.arg = arg || ''; S.ls = null; S.lp = null;
      if (key === 'company') S.per = 'all'; else if (S.per === 'all' && S.stack[S.stack.length - 1].key === 'company') S.per = 'month';
      X.go('reports');
    }
    function back() {
      var s = S.stack.pop(); S.ls = null; S.lp = null;
      if (!s) { X.go(S.tab); return; }
      S.key = s.key; S.arg = s.arg; S.per = s.per;
      if (s.out) { X.go(s.out); } else X.go('reports');
      root.scrollTo(0, s.y || 0);
    }
    /* from anywhere else in the admin: a company, a person, a team */
    function start(from, key, arg) { S.tab = from; S.stack = key ? [{ out: from, key: null, arg: '', per: 'month', y: root.scrollY }] : []; S.key = key || null; S.arg = arg || ''; S.per = key === 'company' ? 'all' : 'month'; S.lp = null; S.ls = null; X.go('reports'); }
    function pick(key) {
      if (key === 'inventory') return dlInv();
      if (key === 'lists') return A._view('lists'), X.go('analysis');
      if (key === 'company') return X.entry().picker(t('Which company?'), A.listed().slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (c) { return [c.id, c.name]; }), '', X.closeSheet, function (v) { X.closeSheet(); open('company', v); });
      if (key === 'agent') return X.entry().picker(t('Which team or sales agent?'), X.teams().map(function (tm) { return [tm.id, tl(tm), t('Team')]; }).concat(X.people().filter(function (p) { return p.role === 'sales'; }).sort(function (a, b) { return (b.active - a.active) || a.name.localeCompare(b.name); }).map(function (p) { return [p.id, p.name, p.active ? tl(X.team(p.team_id)) : t('Switched off')]; })), '', X.closeSheet, function (v) { X.closeSheet(); open('agent', v); });
      open(key);
    }
    function dlInv() {
      X.showSheet('<div><h3>' + t('Inventory') + '</h3><p class="role">' + t('Available and on hold, by line and building') + '</p></div><div class="form"><div class="rep-acts"><button class="btn" type="button" data-rp-inv="pdf">PDF</button><button class="btn ghost" type="button" data-rp-inv="xlsx">Excel</button></div></div>');
    }
    function ownDates() {
      var r = range();
      X.showSheet('<div class="fl-top"><h3>' + t('Dates') + '</h3></div><div class="form"><div class="range"><label class="fld">' + t('From') + '<input id="rpA" type="date" value="' + r.from + '"></label><label class="fld">' + t('To') + '<input id="rpB" type="date" value="' + r.to + '"></label></div><p class="note bad" id="aErr" hidden></p><button class="btn" type="button" id="rpOk">' + t('Show these dates') + '</button></div>');
      $('rpOk').onclick = function () { var a = $('rpA').value, b = $('rpB').value; if (!a || !b || a > b) { $('aErr').textContent = t('The first date comes before the second.'); $('aErr').hidden = false; return; } S.from = a; S.to = b; S.per = 'own'; X.closeSheet(); X.redraw(); };
    }
    function unitSheet(c) {
      var l = A.events().filter(function (e) { return e.company_id && (e.unit_code === c || parts(e).some(function (x) { return x.c === c; })); }).sort(newest), z = {}; l.filter(special).forEach(function (e) { z[e.company_id] = 1; });
      var st = unitState(c), days = X.entry().days(l, function (e) { return day(e.on_date); }, X.entry().line);
      X.showSheet('<div><h3>' + nm(c) + (st[1] ? ' <span class="pillg' + (st[0] === 'sold' ? ' g' : '') + '">' + esc(st[1]) + '</span>' : '') + '</h3><p class="role">' + esc(unitLine(c)) + '</p></div><div class="form"><div class="adm-stats two"><div><b>' + keys(z).length + '</b><span>' + t('Companies it was sent to') + '</span></div><div><b>' + l.filter(special).length + '</b><span>' + t('Special requests') + '</span></div></div>' + (l.length > 5 ? win(days) : '<div class="adm-days">' + days + '</div>') + '</div>');
    }
    /* ---- the files ---- */
    function download(as, btn) {
      var m = model(S.key, S.arg), rep = m.old ? A.describe(m.r, m.old) : A.base(m.title, m.kind, m.r, m.none ? [] : m.tiles, m.secs, m.answer);
      var fT = m.r.all ? t('All time') : A.fileRange(m.r);
      if (!m.old) { rep.subtitle = [m.line && !m.none ? m.line : '', fT].filter(Boolean).join(' · '); rep.range = fT; rep.where = m.where; rep.meta = rep.meta.filter(function (x) { return x[0] !== t('What it covers'); }); rep.meta[0][1] = fT; }
      A.make(rep, as, btn, m.r);
    }
    function click(ev) {
      var h = function (a) { return ev.target.closest('[' + a + ']'); }, x, k;
      if (h('data-rp-back')) { back(); return true; }
      if ((x = h('data-rp-per'))) { if (x.dataset.rpPer === 'own') ownDates(); else { S.per = x.dataset.rpPer; X.redraw(); } return true; }
      if ((x = h('data-rp-uby'))) { S.uby = x.dataset.rpUby; X.redraw(); return true; }
      if ((x = h('data-rp-vby'))) { S.vby = x.dataset.rpVby; X.redraw(); return true; }
      if ((x = h('data-rp-pt'))) { S.pt = x.dataset.rpPt; X.redraw(); return true; }
      if ((x = h('data-rp-dl'))) { download(x.dataset.rpDl, x); return true; }
      if ((x = h('data-rp-inv'))) { A.inventory(x.dataset.rpInv, x); return true; }
      if ((x = h('data-rp-go'))) {
        k = x.dataset.rpGo.split(':');
        if (k[0] === 'unit') unitSheet(k[1]); else if (k[0] === 'entry') X.entry().open(k[1]); else open(k[0], k[1]);
        return true;
      }
      if ((x = h('data-rp-from'))) { k = x.dataset.rpFrom.split(':'); X.closeSheet(); start(X.tab(), k[0], k[1]); return true; }
      if ((x = h('data-rp'))) { pick(x.dataset.rp); return true; }
      return false;
    }
    return { screen: screen, click: click, start: start, tab: function () { return S.tab; }, changed: function () { var u = got.units; got = {}; if (u) got.units = u; }, _model: function (k, a) { return model(k, a); }, _state: S };
  };
}(window));
