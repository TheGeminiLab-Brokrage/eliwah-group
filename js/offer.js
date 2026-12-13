/* ------------------------------------------------------------------
   ELIWAH GROUP: the offer, made the MAIN MARKS way (build 12, 9 Dec 2026).

   His word (9 Dec 2026): "make the layout exactly like main marks ... a send offer button only ... then the user
   selects general broadcast or special request ... do not add any companies ... if the user selects WhatsApp post,
   he has the button of add a name or add the incentive ... the PDF exactly like Main Marks, the footers, the
   headers, a render, then a location render, then the unit in the layout highlighted, but of course Eliwah."
   Then (same day): "the footer overlaps ... a small button under the layout to select multiple units in one offer
   ... stated as one unit with the total price combined and the space combined ... the WhatsApp post or PDF in
   Arabic."

   Ported from Main Marks (mainmarks-app, build 230):
     js/lineflow.js   selectUnit: the unit card, "Payment plan", the tiles, the year table, "Send offer on WhatsApp";
                      askAudience: "Who is this offer for?" (Special request / General broadcast, then Offer PDF /
                      WhatsApp post). No company list yet: the company is typed, as Main Marks had it before its list.
     js/post.js       the WhatsApp post sheet: the picture, "Add my name and number", the caption's own layout,
                      Copy text, Send on WhatsApp; Arabic lines open with a right-to-left mark (its build 198).
     js/pdf.js        the offer PDF: cover, the project and where it is, the unit on its floor, the plan, the schedule,
                      Main Marks' footer on every page; Arabic mirrored right to left, shaped by js/arabic.js.
   Added for Eliwah: "Add sales and manager incentive" in the post (config.incentives, % of the FINAL price, after the
   discount; the company's own commission is never written); a language choice in the sheet (the app is English);
   several units offered as ONE (ctx.u.multi: the codes, the areas and the prices added up).
   Every figure comes from js/payplan.js. Nothing here works out a payment by itself.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  var ELI = root.ELI || (root.ELI = {});
  var V = (root.CONFIG && CONFIG.build) || '0';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function money(v) { return Math.round(v).toLocaleString('en-US'); }
  function m2(n) { return (Math.round(n * 10) / 10).toLocaleString('en-US'); }
  function pct(f, d) { var k = Math.pow(10, d || 0); return (Math.round(f * 100 * k) / k) + '%'; }
  var MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  var MONTH = 'January February March April May June July August September October November December'.split(' ');
  var MON_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var ORD_AR = { 1: 'الأول', 2: 'الثاني', 3: 'الثالث', 4: 'الرابع', 5: 'الخامس', 6: 'السادس', 7: 'السابع', 8: 'الثامن', 9: 'التاسع' };
  var USE_AR = { Shop: 'محل', Clinic: 'عيادة', Office: 'مكتب', Apartment: 'شقة', Unit: 'وحدة' };
  var USE_AR_MANY = { Shop: 'محلات', Clinic: 'عيادات', Office: 'مكاتب', Apartment: 'شقق', Unit: 'وحدات' };
  var RLM = String.fromCharCode(0x200F);
  /* an English name inside Arabic: held together left to right (Main Marks post.js isoPct), or "99 Mall · 9MC" reads "Mall · 9MC 99" */
  function iso(s) { return String.fromCharCode(0x2066) + s + String.fromCharCode(0x2069); }
  function after(m) { return m === 12 ? 'after 1 year' : m === 18 ? 'after 1.5 years' : m % 12 === 0 ? 'after ' + (m / 12) + ' years' : 'after ' + m + ' months'; }
  function afterAr(m) { return m === 12 ? 'بعد سنة' : m === 18 ? 'بعد سنة ونصف' : m === 24 ? 'بعد سنتين' : m % 12 === 0 ? 'بعد ' + (m / 12) + ' سنوات' : 'بعد ' + m + ' أشهر'; }
  function floorAr(n) {
    var pre = '', m = /^(9MC|99 Mall)\s+(.*)$/.exec(n);
    if (m) { pre = m[1]; n = m[2]; }
    var k = /^(\d)/.exec(n);
    var out = /^lower ground/i.test(n) ? 'الدور الأرضي السفلي' : /^ground/i.test(n) ? 'الدور الأرضي' : k ? 'الدور ' + ORD_AR[k[1]] : n;
    return pre ? out + ' · ' + pre : out;
  }
  /* 13 Dec 2026: a unit over two floors (East Hub GR-34, a duplex) carries its own floor words from the list
     (scripts/plans-book.js floorName / floorNameAr); every other unit is on its plan's floor */
  function floorOf(ctx) { return (ctx.u && ctx.u.floorName) || ctx.pl.name; }
  function floorArOf(ctx) { return ctx.u && ctx.u.floorNameAr ? ctx.u.floorNameAr : floorAr(ctx.pl.name); }
  function handheld() { return !!(root.matchMedia && matchMedia('(pointer: coarse)').matches) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent); }
  function canShare(d) { try { return !!(navigator.canShare && navigator.canShare(d)); } catch (e) { return false; } }
  function saveFile(file) {
    var a = el('a'); a.href = URL.createObjectURL(file); a.download = file.name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function copyText(text) {
    try { if (navigator.clipboard && root.isSecureContext) { navigator.clipboard.writeText(text).catch(function () {}); return true; } } catch (e) {}
    return false;
  }
  function agentName() { var s = root.N && N.auth && N.auth.current(); return (s && s.name) || ''; }
  /* the unit's outlines: one unit has one, several offered as one have one each */
  function polysOf(u) { return u.polys || (u.poly && u.poly.length > 2 ? [u.poly] : []); }

  /* THE WORDS, in the language of the offer (the app itself is English; the post and the PDF can be Arabic) */
  function words(lang, ctx) {
    var ar = lang === 'ar', p = ctx.p, A = p.ar || {}, LA = (A.lines || {})[ctx.l.id] || [ctx.l.name, ctx.l.kind], u = ctx.u;
    var W = {
      ar: ar,
      use: ar ? (USE_AR[ctx.use[0]] || ctx.use[0]) : ctx.use[0],
      line: ar ? LA[0] : ctx.l.name,
      lineKind: ar ? LA[1] : ctx.l.kind,
      place: ar ? (A.place || p.place) : p.place,
      where: ar ? (A.where || p.where) : p.where,
      kind: ar ? (A.kind || p.kind) : p.kind,
      facts: ar && A.facts ? A.facts.map(function (f) { return { k: f[0], v: f[1] }; }) : (p.facts || []),
      floor: ar ? floorArOf(ctx) : floorOf(ctx),
      sqm: function (v) { return m2(v) + (ar ? ' متر مربع' : ' m²'); },   /* 10 Dec: a ² beside Arabic jumps sides on a phone; written out, as the PDF and the picture do */
      egp: function (v) { return ar ? money(v) + ' جنيه' : 'EGP ' + money(v); },
      mon: function (d) { return (ar ? MON_AR : MON)[d.getMonth()] + ' ' + d.getFullYear(); },
      day: function (d) { return d.getDate() + ' ' + (ar ? MON_AR : MON)[d.getMonth()] + ' ' + d.getFullYear(); },
      long: function (d) { return d.getDate() + ' ' + (ar ? MON_AR : MONTH)[d.getMonth()] + ' ' + d.getFullYear(); },
      after: ar ? afterAr : after,
      plan: function (pl) { return ar ? (pl.nameAr || pl.name) : pl.name; }
    };
    W.area = W.sqm(u.m2) + (u.outM2 ? ' + ' + W.sqm(u.outM2) + (ar ? ' خارجي' : ' outdoor') : '');
    /* several units offered as one: "Shop GR-7 + GR-8" (his word: "stated as one unit") */
    W.title = W.use + ' ' + ctx.unitName;
    /* 10 Dec 2026, his report ("the arabic still messed up when the user selects multiple units ... one or 2 fine, more
       units it gets messed up"): "A501 + A506 + A515 + A516" was ONE run of English inside an Arabic line; too long for
       the WhatsApp bubble, it wrapped, and in right-to-left text the wrapped end ("+ A517") landed at the start of the
       next line. Now, in Arabic, several units are named the Arabic way: the plural, then the codes joined by the Arabic
       comma, each code closed by a right-to-left mark, so every code stands alone, the list reads right to left and
       can only break between two codes: "مكاتب A501، A506، A515". One unit: as before. */
    var many = u.multi && u.multi.length > 1;
    /* 10 Dec, second report (6 units still messed up on his iPhone): invisible marks are not kept by WhatsApp there. A real
       Arabic letter between every two codes keeps each code apart on any phone: "مكاتب A501 و A506 و A515". */
    W.codes = ar && many ? u.multi.join(' و ') : (ar ? iso(ctx.unitName) : ctx.unitName);
    W.useN = ar && many ? (USE_AR_MANY[ctx.use[0]] || W.use) : W.use;
    W.count = ar && many ? u.multi.length + ' ' + W.useN : W.use;
    return W;
  }

  /* the schedule of one plan for one unit, from js/payplan.js; null with no price (no offer without a price) */
  function sched(ctx, plan) { return ctx.price > 0 ? PAYPLAN.schedule(plan, ctx.price, new Date(), ctx.p.maintenance) : null; }

  /* ================================================================ 4 · unit details (Main Marks selectUnit) */
  /* ctx: { p, l, pl (the floor), u, use:[one, many], who, price, priceLive, priceAsOf, statusAsOf, unitName } */
  function details(host, ctx) {
    var p = ctx.p, u = ctx.u, many = !!u.multi;
    host.textContent = '';
    var detail = el('div', 'q-detail');
    var card = el('div', 'q-unitcard');
    var area = u.outM2 ? [[many ? 'Total indoor area' : 'Indoor area', m2(u.m2) + ' m²'], [many ? 'Total outdoor area' : 'Outdoor area', m2(u.outM2) + ' m²']]
      : [[many ? 'Total area' : 'Area', m2(u.m2) + ' m²']];
    /* ELIWAH 13 Dec 2026 (the margin, Najm's rule): the list price is kept; ctx.price is what this offer sends */
    if (ctx.listPrice === undefined) ctx.listPrice = ctx.price;
    ctx.price = ctx.listPrice; ctx.margin = 0;
    function paintCard() {
      card.textContent = '';
      [[many ? 'Units' : 'Unit', ctx.unitName], ['Floor', floorOf(ctx)], ['Type', many ? u.multi.length + ' ' + ctx.use[1] + ', offered as one' : ctx.use[0]]].concat(area)
        .concat(ctx.price ? [[many ? 'Total price' : 'Price', 'EGP ' + money(ctx.price)]] : [])
        .concat(ctx.price && !u.outM2 ? [['Price per m²', money(ctx.price / u.m2) + ' EGP/m²']] : [])
        .forEach(function (x) {
          var c = el('div');
          c.appendChild(el('span', 'q-lab', x[0]));
          c.appendChild(el('span', 'q-v', x[1]));
          card.appendChild(c);
        });
    }
    paintCard();
    detail.appendChild(card);
    var assume = el('ul', 'q-assume');
    assume.appendChild(el('li', null, (ctx.price ? 'Price, area' : 'Area') + ' and status from ' + ctx.who + '’s unit list' +
      (ctx.statusAsOf ? ', as of ' + ctx.statusAsOf : '') + (ctx.price && !ctx.priceLive && ctx.priceAsOf ? '; price as of ' + ctx.priceAsOf : '') + '.'));
    if (many) assume.appendChild(el('li', null, u.multi.length + ' ' + ctx.use[1] + ' offered as one: the price and the area are their totals.'));

    var plans = (CONFIG.paymentPlans || {})[p.plans] || [];
    /* fail closed: no price, no offer */
    if (!ctx.price) {
      detail.appendChild(el('p', 'q-empty', many ? 'One of these ' + ctx.use[1] + ' has no price on the list yet, so no offer can be made on them.'
        : 'This ' + ctx.use[0].toLowerCase() + ' has no price on the list yet, so no offer can be made on it.'));
      /* 12 Dec 2026, his word: "remove anything that show that this is not a final product": the list is not shown */ host.appendChild(detail); return;
    }
    if (!plans.length) {
      detail.appendChild(el('p', 'q-empty', 'No payment plan applies to this unit yet.'));
      /* 12 Dec 2026, his word: "remove anything that show that this is not a final product": the list is not shown */ host.appendChild(detail); return;
    }
    var keep = 'eliwah.plan.' + p.id, planId = null;
    try { planId = localStorage.getItem(keep); } catch (e) {}
    if (!plans.some(function (x) { return x.id === planId; })) planId = plans[0].id;
    /* THE MARGIN (Muhanad, 13 Dec 2026: "the same feature we had in the Najm app"; Najm 17 Nov 2026): a sales agent may
       raise the price by 5 to 15 percent, whole steps, to keep room for an exception later. The raised price then IS the
       price: the plan, the instalments, the PDF and the post all come from it, and nothing the client sees says it was
       raised. Off each time a unit opens (fail closed); the percent last chosen is kept. Only the agent sees the list price. */
    var MG = { min: 5, max: 15 }, mg = { on: false, pct: 7 };
    try { var kp = Number(localStorage.getItem('eliwah.margin.pct')); if (kp >= MG.min && kp <= MG.max) mg.pct = kp; } catch (e) {}
    var mBox = el('div', 'q-mg');
    var mHead = el('button', 'q-mg-row'); mHead.type = 'button'; mHead.setAttribute('role', 'switch');
    var mTx = el('span', 'q-mg-tx'); mTx.appendChild(el('b', null, 'Add a margin')); mTx.appendChild(el('span', null, 'Room for an exception later'));
    mHead.appendChild(mTx); mHead.appendChild(el('span', 'q-mg-sw'));
    mBox.appendChild(mHead);
    var mBody = el('div', 'q-mg-body');
    var mBig = el('p', 'q-mg-big'), mRg = el('input', 'q-mg-rg'), mSum = el('p', 'q-mg-sum');
    mRg.type = 'range'; mRg.min = MG.min; mRg.max = MG.max; mRg.step = 1; mRg.setAttribute('aria-label', 'Margin on the price, percent');
    var mTicks = el('div', 'q-mg-ticks');
    for (var mi = MG.min; mi <= MG.max; mi++) mTicks.appendChild(el('span'));
    mBody.appendChild(mBig); mBody.appendChild(mRg); mBody.appendChild(mTicks); mBody.appendChild(mSum);
    mBox.appendChild(mBody);
    detail.appendChild(mBox);
    function paintMargin() {
      mBox.classList.toggle('on', mg.on); mHead.setAttribute('aria-checked', String(mg.on)); mBody.hidden = !mg.on;
      mRg.value = mg.pct; mRg.style.setProperty('--f', ((mg.pct - MG.min) / (MG.max - MG.min) * 100) + '%');
      [].forEach.call(mTicks.children, function (x, j) { var v = j + MG.min; x.textContent = v === mg.pct || v === MG.min || v === 10 || v === MG.max ? v + '%' : '·'; x.className = v === mg.pct ? 'on' : ''; });
      ctx.margin = mg.on ? mg.pct : 0;
      ctx.price = mg.on ? Math.round(ctx.listPrice * (1 + mg.pct / 100)) : ctx.listPrice;
      mBig.textContent = '+' + mg.pct + '% · + EGP ' + money(ctx.price - ctx.listPrice);
      mSum.textContent = 'List price EGP ' + money(ctx.listPrice) + ' · only you see this';
    }
    function marginChanged() { paintMargin(); paintCard(); if (ps.value) draw(); }
    mHead.addEventListener('click', function () { mg.on = !mg.on; marginChanged(); });
    mRg.addEventListener('input', function () { mg.pct = Number(mRg.value); try { localStorage.setItem('eliwah.margin.pct', String(mg.pct)); } catch (e) {} marginChanged(); });
    detail.appendChild(el('p', 'q-k', 'Payment plan'));
    var ps = el('select', 'q-select q-plansel');
    ps.setAttribute('aria-label', 'Payment plan');
    plans.forEach(function (x) { var op = el('option', null, x.name); op.value = x.id; ps.appendChild(op); });
    ps.value = planId;
    detail.appendChild(ps);
    var figures = el('div', 'q-figs');
    detail.appendChild(figures);
    var actions = el('div', 'q-actions');
    var send = el('button', 'q-cta', 'Send offer on WhatsApp'); send.type = 'button';
    var note = el('span', 'q-note'); note.setAttribute('aria-live', 'polite');
    actions.appendChild(send); actions.appendChild(note);
    assume.appendChild(el('li', null, 'Payment plans from ' + ctx.who + '’s plan offers, December 2026. Instalments every 3 months; dates count from today.'));

    var current = null;
    function draw() {
      var pl = plans.filter(function (x) { return x.id === ps.value; })[0];
      try { localStorage.setItem(keep, pl.id); } catch (e) {}
      var s = sched(ctx, pl);
      figures.textContent = '';
      current = { pl: pl, s: s };
      /* 10 Dec 2026, his word ("a lot of tabs ... selecting the most important 6 to be shown ... the other tabs could be
         shown if the user selects a button"): AT MOST SIX boxes, what a broker asks first: the price (after the discount),
         the down payment, the bulk payments together, every 3 months (with how many), rent income or maintenance, and
         the total. "All figures" opens the rest: each bulk payment and when, the number of instalments, the first and
         the last instalment. */
      var tiles = el('div', 'q-tiles'), moreT = el('div', 'q-tiles q-tiles-more');
      function tile(k, v, into) { var d = el('div', 'q-tile'); d.appendChild(el('span', 'q-lab', k)); d.appendChild(el('span', 'q-v', v)); (into || tiles).appendChild(d); }
      var bulkRows = s.rows.filter(function (r) { return r.kind === 'bulk'; }), qRows = s.rows.filter(function (r) { return r.kind === 'quarter'; });
      var monY = function (d) { return MON[d.getMonth()] + ' ' + d.getFullYear(); };
      if (s.off) tile('Price after ' + pl.rest.off + '% off', money(s.total));
      tile('Down payment', money(s.down));
      if (bulkRows.length) tile(bulkRows.length === 1 ? 'Then, ' + after(bulkRows[0].month) : 'Bulk payments, ' + bulkRows.length, money(bulkRows.reduce(function (a, r) { return a + r.amount; }, 0)));
      tile('Every 3 months × ' + s.quarters, money(s.each));
      if (s.rent) tile('Rent income a year', money(s.rent.each));
      if (s.maint) tile('Maintenance ' + s.maint.pct + '%, ' + monY(s.maint.date), money(s.maint.amount));   /* one payment, a year before delivery */
      tile('Total payable', money(s.payable));
      /* the rest, behind "All figures" */
      if (bulkRows.length > 1) bulkRows.forEach(function (r) { tile('Bulk payment, ' + after(r.month), money(r.amount), moreT); });
      tile('Instalments', String(s.quarters), moreT);
      if (qRows.length) { tile('First instalment', monY(qRows[0].date), moreT); tile('Last instalment', monY(qRows[qRows.length - 1].date), moreT); }
      if (!s.off) tile('Price', money(s.total), moreT);
      moreT.hidden = !figures._open;
      var moreB = el('button', 'q-ghost q-more', figures._open ? 'Fewer figures' : 'All figures');
      moreB.type = 'button'; moreB.setAttribute('aria-expanded', String(!!figures._open));
      moreB.addEventListener('click', function () {
        figures._open = !figures._open; moreT.hidden = !figures._open;
        moreB.textContent = figures._open ? 'Fewer figures' : 'All figures'; moreB.setAttribute('aria-expanded', String(figures._open));
      });
      figures.appendChild(tiles);
      figures.appendChild(moreB);
      figures.appendChild(moreT);
      figures.appendChild(table(s));
    }
    ps.addEventListener('change', draw);
    paintMargin();
    draw();
    /* for the walks: the offer this card would send now */
    ELI.offerNow = function () { return current && { ctx: ctx, pl: current.pl, s: current.s }; };

    send.addEventListener('click', function () {
      if (!current) return;
      var c = { ctx: ctx, pl: current.pl, s: current.s };
      var made = {};
      askAudience(function (who) {
        if (who.format === 'post') { openPost(c, who, sent(c, who, 'post')); return; }
        deliver(made[who.lang], offerText(c, who.lang), note, sent(c, who, 'pdf'));
      }, { start: function (lang) { return makePdf(c, lang).then(function (r) { made[lang] = r; return r; }); } });
    });
    detail.appendChild(actions);
    /* 12 Dec 2026, his word: "remove anything that show that this is not a final product": the list is not shown */
    host.appendChild(detail);
  }

  /* Main Marks' schedule (lineflow.js table/sheet): ONE table, year-grouped, the down payment first; it opens on the
     first 3 years and scrolls inside itself for the rest */
  var FIRST_YEARS = 3;
  function table(s) {
    var wrap = el('div', 'q-sched-wrap');
    var yearly = {};
    s.rows.forEach(function (r) { if (r.kind !== 'down') { var y = Math.max(1, Math.ceil(r.month / 12)); yearly[y] = (yearly[y] || 0) + r.amount; } });
    var later = s.rows.filter(function (r) { return r.month > FIRST_YEARS * 12; });
    var box = el('div', 'q-sched' + (later.length ? ' q-sched-scroll' : ''));
    var tb = el('table'), hr = el('tr');
    ['Year', 'Instalment', 'Date', 'Amount (EGP)', '%', 'Yearly %'].forEach(function (h) { hr.appendChild(el('th', null, h)); });
    var thead = el('thead'); thead.appendChild(hr); tb.appendChild(thead);
    var body = el('tbody'), seen = {}, n = 0;
    /* 13 Dec 2026, his word: on a rent plan the dates the client COLLECTS rent stand out in the table, so he sees the
       income. One row on each rent date, after that day's payment; never added to the payments, the % or the year */
    var list = s.rows.slice();
    if (s.rent) s.rent.dates.forEach(function (d, k) { list.push({ month: 12 * (k + 1), date: d, kind: 'rent', amount: s.rent.each }); });
    list.sort(function (a, b) { return a.month - b.month || (a.kind === 'rent') - (b.kind === 'rent'); });
    list.forEach(function (r) {
      var tr = el('tr'), y = Math.max(1, Math.ceil(r.month / 12)), first = false;
      if (r.kind === 'rent') {
        tr.className = 'is-rent';
        tr.appendChild(el('td', null, ''));
        tr.appendChild(el('td', null, 'Rent income to you'));
        tr.appendChild(el('td', null, r.date.getDate() + ' ' + MON[r.date.getMonth()] + ' ' + r.date.getFullYear()));
        tr.appendChild(el('td', 'num', '+ ' + money(r.amount)));
        tr.appendChild(el('td', 'num', s.rent.pct + '%'));
        tr.appendChild(el('td', 'num', 'of price'));
        tr.dataset.m = r.month;
        body.appendChild(tr);
        return;
      }
      if (r.kind === 'down') {
        tr.className = 'is-dp';
        tr.appendChild(el('td', null, 'DP'));
        tr.appendChild(el('td', null, 'Down payment'));
      } else {
        first = !seen[y]; seen[y] = true;
        if (first) tr.className = 'is-year';
        tr.appendChild(el('td', null, first ? 'Year ' + y : ''));
        tr.appendChild(el('td', null, r.kind === 'bulk' ? 'Bulk payment' : 'Inst. ' + (++n)));
      }
      tr.appendChild(el('td', null, r.date.getDate() + ' ' + MON[r.date.getMonth()] + ' ' + r.date.getFullYear()));
      tr.appendChild(el('td', 'num', money(r.amount)));
      tr.appendChild(el('td', 'num', pct(r.amount / s.total, 2)));
      tr.appendChild(el('td', 'num', r.kind === 'down' ? pct(r.amount / s.total, 2) : first ? pct(yearly[y] / s.total, 2) : ''));
      tr.dataset.m = r.month;
      body.appendChild(tr);
    });
    if (s.maint) {
      var mt = el('tr', 'is-year is-maint');
      mt.appendChild(el('td', null, ''));
      mt.appendChild(el('td', null, 'Maintenance'));
      mt.appendChild(el('td', null, s.maint.date.getDate() + ' ' + MON[s.maint.date.getMonth()] + ' ' + s.maint.date.getFullYear()));
      mt.appendChild(el('td', 'num', money(s.maint.amount)));
      mt.appendChild(el('td', 'num', s.maint.pct + '%'));
      mt.appendChild(el('td', 'num', 'of price'));
      mt.dataset.m = 9999;
      body.appendChild(mt);
    }
    tb.appendChild(body); box.appendChild(tb); wrap.appendChild(box);
    if (later.length) {
      box.tabIndex = 0; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Payment schedule');
      var lastY = Math.ceil(later[later.length - 1].month / 12);
      wrap.appendChild(el('p', 'q-sched-hint', 'Every payment to Year ' + lastY + ' · scroll the table'));
      requestAnimationFrame(function () { fitSched(box); });
    }
    return wrap;
  }
  /* 10 Dec 2026: the 15% plan pays nothing in its first 3 years but the bulks, so a window cut at year 3 held four rows
     and looked tiny. The window now shows at least ten rows, or the first 3 years if they are more. */
  var MIN_ROWS = 10;
  function fitSched(box) {
    var trs = [].slice.call(box.querySelectorAll('tbody tr'));
    var at = trs.findIndex(function (tr) { return Number(tr.dataset.m) > FIRST_YEARS * 12; });
    if (at < 0 || !box.offsetHeight) return;
    if (at < MIN_ROWS) { if (trs.length <= MIN_ROWS) { box.style.maxHeight = ''; return; } at = MIN_ROWS; }
    var first = trs[at];
    box.style.maxHeight = Math.round(first.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop) + 'px';
  }

  /* the offer as text, Main Marks' offerText, sent with the PDF */
  function offerText(c, lang) {
    var ctx = c.ctx, s = c.s, pl = c.pl, T = words(lang, ctx), L = [];
    var bulks = s.rows.filter(function (r) { return r.kind === 'bulk'; });
    if (T.ar) {
      L.push('*' + T.useN + ' ' + T.codes + '*');
      L.push(T.line + ' · ' + iso(ctx.p.name));   /* 10 Dec: an Arabic word first, so WhatsApp sets the message right to left */
      L.push(T.floor + ' · ' + T.area);
      L.push('السعر: ' + T.egp(ctx.price));
      L.push('الخطة: ' + T.plan(pl));
      if (s.off) L.push('السعر بعد خصم ' + pl.rest.off + '% على المتبقي: ' + T.egp(s.total));
      L.push('المقدم: ' + T.egp(s.down));
      bulks.forEach(function (r) { L.push('ثم ' + T.after(r.month) + ': ' + T.egp(r.amount)); });
      L.push('القسط كل 3 أشهر: ' + T.egp(s.each) + ' × ' + s.quarters + (pl.rest.firstMonth > 3 ? '، يبدأ ' + T.mon(s.firstQuarter) : ''));
      if (s.rent) L.push('عائد إيجاري: ' + T.egp(s.rent.each) + ' سنوياً لأول ' + s.rent.years + ' سنوات');
      if (s.maint) L.push('الصيانة ' + iso(s.maint.pct + '%') + ' من سعر القائمة: ' + T.egp(s.maint.amount) + '، تُسدد ' + T.mon(s.maint.date) + ' (قبل التسليم بسنة)');
      L.push('');
      L.push('متاح حتى ' + T.day(new Date()) + (agentName() ? ' · ' + agentName() : '') + ' · Eliwah Group');
      return L.map(function (l) { return l ? RLM + l : l; }).join('\n');
    }
    L.push('*' + ctx.l.name + ' · ' + T.title + '*');
    L.push(ctx.p.name + ' · ' + T.floor + ' · ' + T.area);
    L.push('Price: ' + T.egp(ctx.price));
    L.push('Plan: ' + pl.name);
    if (s.off) L.push('Price after ' + pl.rest.off + '% off the rest: ' + T.egp(s.total));
    L.push('Down payment: ' + T.egp(s.down));
    bulks.forEach(function (r) { L.push('Then, ' + after(r.month) + ': ' + T.egp(r.amount)); });
    L.push('Quarterly instalment: ' + T.egp(s.each) + ' × ' + s.quarters + (pl.rest.firstMonth > 3 ? ', from ' + T.mon(s.firstQuarter) : ''));
    if (s.rent) L.push('Rent income: ' + T.egp(s.rent.each) + ' a year for the first ' + s.rent.years + ' years');
    if (s.maint) L.push('Maintenance ' + s.maint.pct + '% of the list price: ' + T.egp(s.maint.amount) + ', due ' + T.mon(s.maint.date) + ' (one year before delivery)');
    L.push('');
    L.push('Available as of ' + T.day(new Date()) + (agentName() ? ' · ' + agentName() : '') + ' · ' + (CONFIG.brand.name || 'Eliwah Group'));
    return L.join('\n');
  }

  /* the offer PDF leaves the app (Main Marks deliver): a phone shares the file through its own sheet (the text is
     copied first, WhatsApp often drops it); a laptop opens WhatsApp with the text and saves the PDF to attach */
  /* BUILD 13: THE OFFER LEFT THE APP, so it is saved to the store (Main Marks js/lineflow.js sent(), js/auth.js
     offerLeaving / offerLeft / offerNotSent). One function, called with 'start' just before a phone's share sheet
     opens, 'ok' when the offer went, 'no' when the agent closed the sheet. A special request names its company
     (or sends a new name to the admin for approval); a general broadcast names none. Several units offered as one
     are one send. Nothing happens without the store or without a signed-in person. */
  /* 10 Dec 2026: a marketing account (offers and posts only, his pick) */
  function marketing() { var A = root.MM && MM.auth, s = A && A.current && A.current(); return !!(s && s.role === 'marketing'); }
  function sent(c, who, channel) {
    var A = root.MM && MM.auth;
    if (marketing()) return function () {};   /* marketing material is not sales activity: nothing is logged */
    if (who && who.audience === 'test') return function () {};   /* ELIWAH 13 Dec 2026: the CCO's test offer is counted nowhere */
    if (!A || !A.offerLeaving || !(A.real && A.real()) || !root.ELI.storeCode) return function () {};
    var ctx = c.ctx, u = ctx.u, p = ctx.p, list = u.multi ? u.units : [u], P = (root.PRICES || {})[p.id] || {};
    var product = (root.ELI.PRODUCT || {})[ctx.l.id] || ctx.l.name;
    var facts = list.map(function (x) {
      var raw = String(x.code).toUpperCase();
      return { c: root.ELI.storeCode(p.id, raw), t: product, b: p.name, f: ctx.pl.name, a: x.m2 > 0 ? x.m2 : undefined, v: P[raw] > 0 ? P[raw] : undefined };
    });
    var key = facts.map(function (x) { return x.c + ':' + p.plans + '-' + c.pl.id; }).sort().join('+');
    var row = { company: who.audience === 'broker' ? who.company : null, propose: !!(who.audience === 'broker' && who.isNew), product: product,
      direct: who.audience === 'direct' ? who.client : undefined, margin: ctx.margin || undefined, listValue: ctx.margin ? ctx.listPrice : undefined,
      project: p.id, channel: channel, unit: u.multi ? null : facts[0].c, area: u.multi ? null : u.m2, value: ctx.price || null, key: key, units: facts };
    var ref = null;
    return function (stage) {
      if (stage === 'start') { ref = A.offerLeaving(row); return; }
      if (stage === 'no') { if (A.offerNotSent) A.offerNotSent(ref); ref = null; return; }
      if (!ref) ref = A.offerLeaving(row);
      A.offerLeft(ref); ref = null;
    };
  }
  function deliver(made, text, note, leave) {
    leave = leave || function () {};
    var file = null;
    try { if (made) file = new File([made.blob], made.name, { type: 'application/pdf' }); } catch (e) { file = null; }
    copyText(text);
    if (file && handheld() && canShare({ files: [file] })) {
      var payload = canShare({ files: [file], text: text }) ? { files: [file], text: text } : { files: [file] };
      leave('start');
      navigator.share(payload).then(function () { leave('ok'); note.textContent = 'Offer PDF shared. The text is copied too, in case WhatsApp drops it.'; },
        function (e) { if (e && e.name === 'AbortError') { leave('no'); note.textContent = 'Not sent.'; return; } leave('ok'); saveFile(file); note.textContent = 'The share sheet did not open, so the PDF is saved and the text copied.'; });
      return;
    }
    try { root.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank', 'noopener'); } catch (e) {}
    leave('ok');
    if (file) { saveFile(file); note.textContent = 'WhatsApp opened with the text. The offer PDF is downloaded: attach it there.'; }
    else note.textContent = 'WhatsApp opened with the text. The offer PDF could not be made.';
  }

  /* ================================================================ who is this offer for (Main Marks askAudience) */
  var AUD_KEY = 'eliwah.audience';
  function askAudience(then, how) {
    var last = null;
    try { last = JSON.parse(sessionStorage.getItem(AUD_KEY) || 'null'); } catch (e) { last = null; }
    var box = el('div', 'q q-who');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'qWhoH');
    var dim = el('div', 'q-who-dim');
    var card = el('div', 'q-who-card');
    card.appendChild(el('p', 'q-k', 'Before you send'));
    var h = el('h3', null, 'Who is this offer for?'); h.id = 'qWhoH';
    card.appendChild(h);
    /* TWO SIDES (Muhanad, 13 Dec 2026: "a swipe that allows the user to lock the offer for a direct client, not a brokerage
       company: he must write the client name, and an optional entry, the client ID in his CRM"; Najm's, 17 Nov 2026).
       A tap or a sideways swipe changes side. A direct client is never a broadcast or a special request; it is saved
       with his name (db/apply-11.js). A sales agent's only: a manager never sells in his own name. */
    var SESS = root.MM && MM.auth && MM.auth.current ? MM.auth.current() : null;
    var SIDES = !(SESS && SESS.role && SESS.role !== 'sales');
    var seg = el('div', 'q-seg'); seg.setAttribute('role', 'tablist'); seg.setAttribute('aria-label', 'Who the offer is for');
    var segThumb = el('span', 'q-seg-thumb'); seg.appendChild(segThumb);
    var sideTabs = ['Brokerage', 'Direct client'].map(function (w, i) {
      var b = el('button', 'q-seg-tab', w); b.type = 'button'; b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { toSide(i); });
      seg.appendChild(b); return b;
    });
    if (SIDES) card.appendChild(seg);
    var dc = el('div', 'q-who-dc'); dc.hidden = true;
    var dcL1 = el('label', 'q-k', 'Client name'); dcL1.setAttribute('for', 'qDcName');
    var dcName = el('input', 'q-select q-who-in'); dcName.id = 'qDcName'; dcName.type = 'text'; dcName.autocomplete = 'off'; dcName.placeholder = 'Full name'; dcName.maxLength = 80;
    var dcL2 = el('label', 'q-k', 'Client ID in your CRM (optional)'); dcL2.setAttribute('for', 'qDcCrm');
    var dcCrm = el('input', 'q-select q-who-in'); dcCrm.id = 'qDcCrm'; dcCrm.type = 'text'; dcCrm.autocomplete = 'off'; dcCrm.placeholder = 'e.g. 48213'; dcCrm.maxLength = 40;
    [dcL1, dcName, dcL2, dcCrm].forEach(function (x) { dc.appendChild(x); });
    dc.appendChild(el('p', 'q-who-note', 'Saved to your activity as a direct client. Not a broadcast, not a company request.'));
    var side = 0;
    function toSide(i) {
      side = i;
      seg.classList.toggle('two', i === 1);
      sideTabs.forEach(function (b, j) { b.setAttribute('aria-selected', String(j === i)); });
      opts.hidden = i === 1; dc.hidden = i !== 1;
      if (i === 1) { audience = 'direct'; co.hidden = true; if (!fmtPicked) setFormat('pdf', false); }
      else { audience = null; [].forEach.call(opts.children, function (b) { b.setAttribute('aria-pressed', 'false'); }); co.hidden = true; }
      check();
    }
    var sx = null, sy = null;
    card.addEventListener('touchstart', function (e) { if (!SIDES || e.target.closest('input')) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    card.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) toSide(dx < 0 ? 1 : 0);
    }, { passive: true });
    var opts = el('div', 'q-who-opts');
    function opt(a, title, sub) {
      var b = el('button', 'q-who-opt'); b.type = 'button'; b.dataset.a = a; b.setAttribute('aria-pressed', 'false');
      b.appendChild(el('b', null, title)); b.appendChild(el('span', null, sub));
      b.addEventListener('click', function () { choose(a); });
      opts.appendChild(b);
    }
    /* Main Marks build 140, for EVERYONE WHO LEADS (ELIWAH 13 Dec 2026, his word: the CCO sends offers "like the manager"):
       an offer from a sales manager, a director or the CCO always names the company that asked, and is handed to the
       sales agent on Team Pulse afterwards. No general broadcast: the store refuses one from them (db/apply-13-cco.js). */
    var forAgent = !!(SESS && /^(sales_manager|director|cco)$/.test(SESS.role || '') && root.MM && MM.auth.real && MM.auth.real());
    opt('broker', 'Special request', 'A broker asked for it. Counted for their company.');
    if (!forAgent) opt('broadcast', 'General broadcast', 'Groups, channels, status. No single company.');
    /* THE TEST OFFER (his word, 13 Dec 2026: "allow the cco to have a general broadcast and this should not be counted as they
       might want to test ... make it called test offer"): the CCO (and the CEO, who has the CCO's view) may send an offer
       to groups or to try the app. It names no company and is saved nowhere: no figure, list or report counts it. */
    var TOP = forAgent && SESS.role === 'cco';
    if (TOP) opt('test', 'Test offer', 'For groups, or to try the app. Not counted anywhere.');
    card.appendChild(opts);
    var hoNote = null;
    if (forAgent) { hoNote = el('p', 'q-who-note', 'After sending, hand it to the sales agent on Team Pulse.'); card.appendChild(hoNote); }
    /* marketing: no special request, no broadcast count; straight to PDF or post, language */
    var MKT = marketing();
    if (MKT) { opts.hidden = true; h.textContent = 'Offer PDF or WhatsApp post'; card.firstChild.textContent = 'Marketing'; }
    /* the company: typed. His word (9 Dec): no companies yet; the list fills this once Eliwah sends it */
    var co = el('div', 'q-who-co'); co.hidden = true;
    var lab = el('label', 'q-k', 'Which company asked?'); lab.setAttribute('for', 'qWhoIn');
    co.appendChild(lab);
    var inp = el('input', 'q-select q-who-in');
    inp.id = 'qWhoIn'; inp.type = 'text'; inp.placeholder = 'Type the brokerage company'; inp.autocomplete = 'off';
    co.appendChild(inp);
    /* BUILD 13, ON THE STORE (Main Marks build 127): the company is one on the admin's list, or a name sent to the
       admin for approval (after three wrong spellings, not any more). Off the store: typed, as before. */
    var A = root.MM && MM.auth, STORE = !!(A && A.real && A.real() && A.companyList);
    var names = STORE ? (A.companyList() || []).map(function (x) { return typeof x === 'string' ? x : x.name; }).filter(Boolean) : [];
    var fresh = null, drop = el('ul', 'q-who-list'); drop.hidden = true; drop.setAttribute('role', 'listbox');
    co.appendChild(drop);
    var coNote = el('span', 'q-who-note', STORE ? 'Loading the companies…' : (CONFIG.brand.short || 'Eliwah') + '’s brokerage list will fill this once it is sent. Type the company for now.');
    co.appendChild(coNote);
    var newNote = el('p', 'q-who-note'); newNote.hidden = true; co.appendChild(newNote);
    card.appendChild(co);
    card.appendChild(dc);
    dcName.addEventListener('input', function () { check(); });
    function listed(v) { var w = String(v || '').trim().toLowerCase(); for (var i = 0; i < names.length; i++) if (names[i].trim().toLowerCase() === w) return names[i]; return null; }
    function matches() {
      var q = inp.value.trim();
      if (!q) return names.slice(0, 30);
      if (A.nameFind || root.MM.nameFind) {
        var idx = names.map(function (n, i) { return i; });
        return (root.MM.nameFind)(idx, q.toLowerCase(), function (i) { return names[i]; }).map(function (x) { return names[x.item !== undefined ? x.item : x]; }).slice(0, 30);
      }
      return names.filter(function (n) { return n.toLowerCase().indexOf(q.toLowerCase()) === 0; }).slice(0, 30);
    }
    function paintDrop(open) {
      if (!STORE) return;
      drop.textContent = '';
      var typed = inp.value.trim(), m = matches();
      if (!open || (m.length === 1 && m[0] === typed)) { drop.hidden = true; return; }
      m.forEach(function (n) {
        var li = el('li', 'q-who-item', n); li.setAttribute('role', 'option');
        li.addEventListener('pointerdown', function (e) { e.preventDefault(); fresh = null; inp.value = n; newNote.hidden = true; drop.hidden = true; check(); });
        drop.appendChild(li);
      });
      if (typed.length >= 2 && !listed(typed)) {
        if (A.mayPropose()) {
          var add = el('li', 'q-who-item q-who-new', '+ Add “' + typed + '” as a new company (the admin approves it)'); add.setAttribute('role', 'option');
          add.addEventListener('pointerdown', function (e) {
            e.preventDefault(); fresh = typed; drop.hidden = true;
            newNote.hidden = false; newNote.textContent = '“' + typed + '” goes to the admin for approval. If it is a listed company spelled differently, it counts against you: ' + A.wrongNames() + ' of 3 so far.';
            check();
          });
          drop.appendChild(add);
        } else drop.appendChild(el('li', 'q-who-none', '“' + typed + '” is not on the company list. Choose a listed company, or ask the admin to add it.'));
      }
      drop.hidden = !drop.children.length;
    }
    if (STORE) {
      inp.addEventListener('focus', function () { paintDrop(true); });
      inp.addEventListener('input', function () { if (fresh !== null && inp.value.trim() !== fresh) { fresh = null; newNote.hidden = true; } paintDrop(true); });
      inp.addEventListener('blur', function () { setTimeout(function () { drop.hidden = true; }, 150); });
      (A.loadCompanies ? A.loadCompanies() : Promise.resolve(names)).then(function (a) {
        names = (a || []).map(function (x) { return typeof x === 'string' ? x : x.name; }).filter(Boolean);
        coNote.textContent = names.length ? names.length + ' companies on the admin’s list.' : 'The admin has not added any company yet. Type the name to send it for approval.';
        check();
      }, function () { coNote.textContent = 'The companies could not be loaded. Check your connection, then open this again.'; });
    }

    function choiceRow(title, cls) {
      var bx = el('div', 'q-who-fmt' + (cls ? ' ' + cls : ''));
      bx.appendChild(el('p', 'q-k', title));
      var os = el('div', 'q-who-fmt-opts');
      bx.appendChild(os); card.appendChild(bx);
      return os;
    }
    var fmtOpts = choiceRow('Send it as');
    function fmtOpt(f, title, sub) {
      var b = el('button', 'q-who-opt'); b.type = 'button'; b.dataset.f = f; b.setAttribute('aria-pressed', 'false');
      b.appendChild(el('b', null, title)); b.appendChild(el('span', null, sub));
      b.addEventListener('click', function () { setFormat(f, true); });
      fmtOpts.appendChild(b);
    }
    fmtOpt('pdf', 'Offer PDF', 'The 5-page offer, for one broker');
    fmtOpt('post', 'WhatsApp post', 'A picture and text, for groups');
    /* his word (9 Dec): the post or the PDF in Arabic too */
    var langOpts = choiceRow('Language', 'q-who-lang');
    function langOpt(lg, title, sub) {
      var b = el('button', 'q-who-opt'); b.type = 'button'; b.dataset.l = lg; b.setAttribute('aria-pressed', 'false');
      var bt = el('b', null, title); if (lg === 'ar') { bt.lang = 'ar'; bt.dir = 'rtl'; }
      b.appendChild(bt); b.appendChild(el('span', null, sub));
      b.addEventListener('click', function () { setLang(lg); });
      langOpts.appendChild(b);
    }
    langOpt('en', 'English', 'The offer in English');
    langOpt('ar', 'العربية', 'The offer in Arabic');
    var format = null, fmtPicked = false, lang = 'en', made = {}, pending = {};
    function setFormat(f, byHand) {
      format = f;
      if (f === 'pdf') begin();
      if (byHand) fmtPicked = true;
      [].forEach.call(fmtOpts.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === f)); });
      check();
    }
    function setLang(lg) {
      lang = lg;
      [].forEach.call(langOpts.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.l === lg)); });
      if (format === 'pdf') begin();
      check();
    }
    var acts = el('div', 'q-who-acts');
    var cancel = el('button', 'q-ghost', 'Cancel'); cancel.type = 'button';
    var go2 = el('button', 'q-cta', 'Continue to WhatsApp'); go2.type = 'button';
    acts.appendChild(cancel); acts.appendChild(go2);
    card.appendChild(acts);
    box.appendChild(dim); box.appendChild(card);
    /* the PDF is made while the question is answered: an iPhone refuses the share sheet once the tap has waited */
    function begin() {
      var lg = lang;
      if (made[lg] || pending[lg] || !(how && how.start)) return;
      pending[lg] = true;
      how.start(lg).then(function () { pending[lg] = false; made[lg] = true; check(); }, function (e) {
        pending[lg] = false; check();
        if (root.console) console.error(e);
        card.insertBefore(el('p', 'q-who-note', 'The offer PDF could not be made, so the text goes alone.'), acts);
      });
    }
    var audience = null;
    function choose(a) {
      audience = a;
      [].forEach.call(opts.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.a === a)); });
      co.hidden = a !== 'broker';
      if (hoNote) hoNote.hidden = a !== 'broker';
      if (a === 'broker' && !inp.value) inp.value = (last && last.audience === 'broker' && last.company) || '';
      if (!fmtPicked) setFormat(a === 'broker' ? 'pdf' : 'post', false);
      check();
    }
    function check() {
      var waitPdf = pending[lang] && format === 'pdf';
      go2.textContent = waitPdf ? 'Preparing the offer PDF…' : format === 'post' ? 'Make the post' : 'Continue to WhatsApp';
      go2.disabled = !!waitPdf || !audience || !format || (audience === 'broker' && !inp.value.trim()) || (audience === 'direct' && !dcName.value.trim()) ||
        (STORE && audience === 'broker' && !listed(inp.value) && fresh !== inp.value.trim());
    }
    inp.addEventListener('input', check);
    function close() {
      box.classList.remove('in');
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 300);
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    cancel.addEventListener('click', close);
    dim.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    go2.addEventListener('click', function () {
      var who = { audience: audience, company: audience === 'broker' ? ((STORE && listed(inp.value)) || inp.value.trim()) : null, format: format, lang: lang };
      if (STORE && audience === 'broker' && !listed(inp.value)) who.isNew = true;
      if (audience === 'direct') who.client = { name: dcName.value.trim().replace(/\s+/g, ' '), crm: dcCrm.value.trim() || null };
      try { sessionStorage.setItem(AUD_KEY, JSON.stringify(who)); } catch (e) {}
      close();
      then(who);
    });
    setLang(last && last.lang === 'ar' ? 'ar' : 'en');
    if (last && last.format) setFormat(last.format, true);
    if (SIDES) toSide(0);
    if (MKT) choose('marketing'); else if (TOP && last && last.audience === 'test') choose('test'); else if (forAgent) choose('broker'); else if (last && last.audience === 'direct' && SIDES) toSide(1); else if (last && last.audience !== 'marketing' && last.audience !== 'direct') choose(last.audience); else check();
    document.body.appendChild(box);
    void box.offsetWidth;
    box.classList.add('in');
  }

  /* ================================================================ the WhatsApp post (Main Marks post.js) */
  var SQ = '🟩 ';    /* Main Marks opens every fact with its orange square; Eliwah's is its lime */
  var AGENT_KEY = 'eliwah.agent', INC_KEY = 'eliwah.incentive';
  function caption(c, agent, withInc, lang) {
    var ctx = c.ctx, s = c.s, pl = c.pl, T = words(lang, ctx), L = [];
    var inc = (CONFIG.incentives || {})[ctx.p.plans];
    var bulks = s.rows.filter(function (r) { return r.kind === 'bulk'; });
    /* 10 Dec 2026, his screenshot ("the text in arabic looks messed up when it is sent ... make sure it is written RTL"):
       WhatsApp lays a whole message out by its FIRST VISIBLE LETTER (the invisible right-to-left mark was not enough on
       his iPhone). The post opened with the unit code, A606, so the whole Arabic text ran left to right. Every Arabic
       line now starts with an Arabic word; English names and codes stay held in place inside (iso). */
    L.push(T.ar ? T.useN + ' ' + T.codes : ctx.unitName);
    L.push(T.ar ? T.line + ' · ' + iso(ctx.p.name) : (ctx.p.name + ' · ' + ctx.l.name).toUpperCase());
    L.push('');
    L.push(SQ + (T.ar ? T.count : T.use) + ' · ' + T.area);
    L.push(SQ + T.floor + ' · ' + T.place);
    L.push(SQ + T.plan(pl));
    L.push('');
    if (T.ar) {
      if (s.off) { L.push(SQ + 'السعر قبل الخصم ~' + money(ctx.price) + '~'); L.push(SQ + '*السعر بعد الخصم ' + money(s.total) + ' جنيه*'); }
      else L.push(SQ + '*السعر ' + money(ctx.price) + ' جنيه*');
      L.push(SQ + 'مقدم ' + money(s.down) + ' جنيه');
      bulks.forEach(function (r) { L.push(SQ + 'ثم ' + money(r.amount) + ' جنيه ' + afterAr(r.month)); });
      L.push(SQ + 'قسط كل 3 أشهر ' + money(s.each) + ' جنيه' + (pl.rest.firstMonth > 3 ? '، يبدأ ' + T.mon(s.firstQuarter) : ''));
      L.push(SQ + 'أي نحو ' + money(Math.ceil(s.each / 3)) + ' جنيه شهرياً');
      if (s.rent) L.push(SQ + 'عائد إيجاري ' + money(s.rent.each) + ' جنيه سنوياً لأول ' + s.rent.years + ' سنوات');
      if (s.maint) L.push(SQ + 'الصيانة ' + iso(s.maint.pct + '%') + ' ' + money(s.maint.amount) + ' جنيه، ' + T.mon(s.maint.date) + ' (قبل التسليم بسنة)');
    } else {
      if (s.off) { L.push(SQ + 'Price before discount ~' + money(ctx.price) + '~'); L.push(SQ + '*Price after discount EGP ' + money(s.total) + '*'); }
      else L.push(SQ + '*Price EGP ' + money(ctx.price) + '*');
      L.push(SQ + 'Down payment EGP ' + money(s.down));
      bulks.forEach(function (r) { L.push(SQ + 'Then EGP ' + money(r.amount) + ' ' + after(r.month)); });
      L.push(SQ + 'Every 3 months EGP ' + money(s.each) + (pl.rest.firstMonth > 3 ? ', from ' + T.mon(s.firstQuarter) : ''));
      L.push(SQ + 'About EGP ' + money(Math.ceil(s.each / 3)) + ' a month');
      if (s.rent) L.push(SQ + 'Rent income EGP ' + money(s.rent.each) + ' a year, for the first ' + s.rent.years + ' years');
      if (s.maint) L.push(SQ + 'Maintenance ' + s.maint.pct + '% EGP ' + money(s.maint.amount) + ', ' + T.mon(s.maint.date) + ' (one year before delivery)');
    }
    /* his word (9 Dec): the brokerage SALES agent's and MANAGER's incentive, each its % of the FINAL price (after the
       discount and everything); the company's own commission is never written */
    if (withInc && inc) {
      var sv = money(Math.round(s.total * inc.sales / 100)), mv = money(Math.round(s.total * inc.manager / 100));
      L.push('');
      if (T.ar) { L.push(SQ + 'حافز مسؤول المبيعات ' + iso(inc.sales + '%') + ': ' + sv + ' جنيه'); L.push(SQ + 'حافز مدير المبيعات ' + iso(inc.manager + '%') + ': ' + mv + ' جنيه');   /* 10 Dec: each N% held as one piece, so it never reads %N */ }
      else { L.push(SQ + 'Sales incentive ' + inc.sales + '%: EGP ' + sv); L.push(SQ + 'Manager incentive ' + inc.manager + '%: EGP ' + mv); }
    }
    if (agent && (agent.name || agent.phone)) {
      var who = [String(agent.name || '').trim(), String(agent.phone || '').trim()].filter(Boolean).join(' · ');
      L.push('', T.ar ? '📞 للتواصل: ' + who : '📞 Contact: ' + who);
    }
    /* Main Marks build 198: an invisible right-to-left mark opens every Arabic line, so WhatsApp reads it right to left */
    return (T.ar ? L.map(function (l) { return l ? RLM + l : l; }) : L).join('\n');
  }

  var imgs = {};
  /* 10 Dec 2026, his report ("east hub logo does not show in the image in the whatsapp post"): a logo SVG with pictures
     inside it (East Hub, Circle, Key) is drawn blank onto a canvas by a phone's Safari, before its inner pictures are
     decoded. Everything DRAWN (the post picture, the PDF) uses the PNG beside each logo SVG (scripts/logo-pngs.js);
     the pages keep the SVGs. */
  function raster(src) { return /-logo\.svg$/.test(src) ? src.replace(/\.svg$/, '.png') : src; }
  function loadImage(src) {
    if (!imgs[src]) imgs[src] = new Promise(function (ok, no) {
      var im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { delete imgs[src]; no(new Error('Could not load ' + src)); };
      im.src = src + (/\?/.test(src) ? '' : '?v=' + V);
    });
    return imgs[src];
  }
  var NAVY = '#061D5A', NIGHT = '#070B15', LIME = '#A8D957', LIME_INK = '#557D1A';
  function tint(hex, a) { var v = parseInt(hex.slice(1), 16); return 'rgba(' + (v >> 16 & 255) + ',' + (v >> 8 & 255) + ',' + (v & 255) + ',' + a + ')'; }
  function path(x, pts) { x.beginPath(); pts.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); }
  function centre(pts) { return [pts.reduce(function (a, q) { return a + q[0]; }, 0) / pts.length, pts.reduce(function (a, q) { return a + q[1]; }, 0) / pts.length]; }
  /* the picture: Main Marks' layout (logo, the row between two rules, the unit on its floor, its facts, then the
     project) on Eliwah's night ground; Arabic words read right to left, the drawing is never mirrored */
  function picture(c, lang) {
    var ctx = c.ctx, p = ctx.p, u = ctx.u, fl = ctx.pl, T = words(lang, ctx), AR = T.ar;
    var F = AR ? '"IBM Plex Sans Arabic", "Montserrat", "Segoe UI", Arial, sans-serif' : '"Montserrat", "Segoe UI", Arial, sans-serif';
    var fontsReady = document.fonts && document.fonts.load ? Promise.all(['600 100px Montserrat', '500 30px Montserrat', '700 22px Montserrat', '600 30px "IBM Plex Sans Arabic"', '500 30px "IBM Plex Sans Arabic"']
      .map(function (f) { return document.fonts.load(f, AR ? 'عيادة' : 'A'); })).catch(function () {}) : Promise.resolve();
    return Promise.all([loadImage(raster(p.logo)), loadImage(fl.img), loadImage(p.postPic || p.offerPic || p.card), fontsReady]).then(function (g) {
      var logo = g[0], plan = g[1], render = g[2];
      var W = 1200, PAD = 56, IW = W - 2 * PAD;
      var DW = IW, DH = Math.round(DW * fl.h / fl.w);
      if (DH > 860) { DH = 860; DW = Math.round(DH * fl.w / fl.h); }
      var lgh = Math.min(96, 360 * logo.naturalHeight / logo.naturalWidth), lgw = lgh * logo.naturalWidth / logo.naturalHeight;
      /* 13 Dec 2026: the render in its own shape, whole (his rule: never cropped); was a fixed 0.56 strip */
      var RW = IW, RH = Math.round(IW * render.naturalHeight / render.naturalWidth);
      var yHead = PAD + lgh + 36, HEADH = 116, yPlate = yHead + HEADH + 44;
      var yText = yPlate + DH + 56, yRule = yText + 262, yRender = yRule + 48;
      var H = yRender + RH + PAD;
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var x = cv.getContext('2d');
      x.imageSmoothingQuality = 'high';
      /* text at the reading start / end of the page */
      function start(t, y) { if ('direction' in x) x.direction = AR ? 'rtl' : 'ltr'; x.textAlign = AR ? 'right' : 'left'; x.fillText(t, AR ? W - PAD : PAD, y); }
      function end(t, y) { if ('direction' in x) x.direction = AR ? 'rtl' : 'ltr'; x.textAlign = AR ? 'left' : 'right'; x.fillText(t, AR ? PAD : W - PAD, y); }
      x.fillStyle = NIGHT; x.fillRect(0, 0, W, H);
      x.drawImage(logo, (W - lgw) / 2, PAD, lgw, lgh);
      x.fillStyle = '#FFFFFF'; x.fillRect(PAD, yHead, IW, 2); x.fillRect(PAD, yHead + HEADH, IW, 2);
      x.font = (AR ? '600 27px ' : '600 25px ') + F; x.textBaseline = 'alphabetic';
      start(AR ? T.place + ' /' : String(T.place).toUpperCase() + ' /', yHead + 50);
      start(AR ? T.where : String(T.where).toUpperCase(), yHead + 86);
      end(AR ? T.line : String(T.line).toUpperCase(), yHead + 68);
      /* the unit (or each of the units offered as one) on its floor: the client's printed plan, lit in lime */
      var dx = Math.round((W - DW) / 2);
      x.fillStyle = '#FFFFFF'; x.fillRect(dx, yPlate, DW, DH);
      x.drawImage(plan, dx, yPlate, DW, DH);
      var all = [];
      polysOf(u).forEach(function (poly) {
        var pts = poly.map(function (q) { return [dx + q[0] / fl.w * DW, yPlate + q[1] / fl.h * DH]; });
        path(x, pts); x.fillStyle = tint(LIME, 0.5); x.fill();
        path(x, pts); x.strokeStyle = LIME; x.lineWidth = 5; x.stroke();
        all = all.concat(pts);
      });
      /* ONE label: units side by side had their labels on top of each other (build 12, first walk) */
      /* 10 Dec 2026, his word: with several units the label ran off the picture ("we can just have it highlighted without
         writing the names"): several units are only lit; their codes are written large under the plan. One unit: its label. */
      if (all.length && !(u.multi && u.multi.length > 1)) [0].forEach(function () {
        var minY = Math.min.apply(null, all.map(function (q) { return q[1]; }));
        var cc = [(Math.min.apply(null, all.map(function (q) { return q[0]; })) + Math.max.apply(null, all.map(function (q) { return q[0]; }))) / 2, minY + 40];
        var name = ctx.unitName;
        x.font = '700 24px "Montserrat", Arial, sans-serif'; if ('direction' in x) x.direction = 'ltr';
        var tw = x.measureText(name).width + 26, ty = Math.max(yPlate + 6, cc[1] - 70);
        x.fillStyle = LIME; x.beginPath(); if (x.roundRect) x.roundRect(cc[0] - tw / 2, ty, tw, 40, 6); else x.rect(cc[0] - tw / 2, ty, tw, 40); x.fill();
        x.fillStyle = NIGHT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, cc[0], ty + 21);
        x.textBaseline = 'alphabetic';
      });
      /* the facts */
      var y = yText;
      x.fillStyle = 'rgba(255,255,255,.62)'; x.font = (AR ? '600 26px ' : '700 22px ') + F;
      if ('letterSpacing' in x && !AR) x.letterSpacing = '4px';
      start(AR ? T.count : String(T.use).toUpperCase(), y + 22);   /* Arabic, several units: "8 مكاتب" */
      if ('letterSpacing' in x) x.letterSpacing = '0px';
      x.fillStyle = LIME;
      var codeTxt = ctx.unitName, cs = 104;
      x.font = '600 ' + cs + 'px "Montserrat", Arial, sans-serif';
      while (x.measureText(codeTxt).width > IW && cs > 28) { cs -= 4;   /* 10 Dec: down to 28 px, so ten and more units still fit the picture */ x.font = '600 ' + cs + 'px "Montserrat", Arial, sans-serif'; }
      if ('direction' in x) x.direction = 'ltr';
      x.textAlign = AR ? 'right' : 'left'; x.fillText(codeTxt, AR ? W - PAD + 4 : PAD - 4, y + 128);
      x.fillStyle = '#FFFFFF'; x.font = '500 40px ' + F;
      /* a canvas puts ² on the wrong side in Arabic (Main Marks post.js): the posts' words */
      start(AR ? (m2(u.m2) + ' متر مربع' + (u.outM2 ? ' + ' + m2(u.outM2) + ' متر مربع خارجي' : '')) : T.area, y + 190);
      x.fillStyle = 'rgba(255,255,255,.62)'; x.font = '500 30px ' + F;
      start(T.floor + ' · ' + (AR ? iso(p.name) : p.name), y + 238);
      x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(PAD, yRule, IW, 2);
      /* the project, where Main Marks draws its master plan */
      var sc = Math.max(RW / render.naturalWidth, RH / render.naturalHeight);
      var sw = RW / sc, sh = RH / sc;
      x.drawImage(render, (render.naturalWidth - sw) / 2, (render.naturalHeight - sh) / 2, sw, sh, PAD, yRender, RW, RH);
      return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('Could not make the picture.')); }, 'image/jpeg', 0.9); });
    });
  }

  function readAgent() { var a = null; try { a = JSON.parse(localStorage.getItem(AGENT_KEY) || 'null'); } catch (e) {} return a || { on: false, name: agentName(), phone: '' }; }
  function saveAgent(a) { try { localStorage.setItem(AGENT_KEY, JSON.stringify(a)); } catch (e) {} }
  function openPost(c, who, leave) {
    leave = leave || function () {};
    var ctx = c.ctx, agent = readAgent(), file = null, fileUrl = null, lang = who.lang === 'ar' ? 'ar' : 'en';
    var inc = (CONFIG.incentives || {})[ctx.p.plans];
    var box = el('div', 'q q-who q-post');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'qPostH');
    var dim = el('div', 'q-who-dim');
    var card = el('div', 'q-who-card q-post-card');
    var head = el('div', 'q-post-head'), hl = el('div');
    hl.appendChild(el('p', 'q-k', 'WhatsApp post · ' + (who.audience === 'broker' && who.company ? who.company : who.audience === 'direct' && who.client ? 'Direct client · ' + who.client.name : who.audience === 'marketing' ? 'Marketing' : who.audience === 'test' ? 'Test offer · not counted' : 'General broadcast') + (lang === 'ar' ? ' · Arabic' : '')));
    var h = el('h3', null, ctx.use[0] + ' ' + ctx.unitName); h.id = 'qPostH';
    hl.appendChild(h); head.appendChild(hl);
    var xb = el('button', 'q-post-x', '×'); xb.type = 'button'; xb.setAttribute('aria-label', 'Close');
    head.appendChild(xb); card.appendChild(head);
    var shot = el('div', 'q-post-shot'); card.appendChild(shot);

    var agentRow = el('label', 'q-post-check');
    var agentOn = el('input'); agentOn.type = 'checkbox'; agentOn.checked = !!agent.on;
    agentRow.appendChild(agentOn); agentRow.appendChild(el('span', null, 'Add my name and number'));
    card.appendChild(agentRow);
    var agentBox = el('div', 'q-post-agent');
    var nameIn = el('input', 'q-select'); nameIn.type = 'text'; nameIn.placeholder = 'Your name'; nameIn.value = agent.name || ''; nameIn.autocomplete = 'name';
    var phoneIn = el('input', 'q-select'); phoneIn.type = 'tel'; phoneIn.placeholder = 'Your mobile number'; phoneIn.value = agent.phone || ''; phoneIn.autocomplete = 'tel'; phoneIn.dir = 'ltr';
    agentBox.appendChild(nameIn); agentBox.appendChild(phoneIn); agentBox.hidden = !agent.on;
    card.appendChild(agentBox);
    var incOn = null;
    if (inc) {
      var incRow = el('label', 'q-post-check');
      incOn = el('input'); incOn.type = 'checkbox';
      try { incOn.checked = localStorage.getItem(INC_KEY) === '1'; } catch (e) {}
      incRow.appendChild(incOn); incRow.appendChild(el('span', null, 'Add sales and manager incentive'));
      card.appendChild(incRow);
      incOn.addEventListener('change', function () { try { localStorage.setItem(INC_KEY, incOn.checked ? '1' : '0'); } catch (e) {} writeText(); });
    }
    var ta = el('textarea', 'q-post-text'); ta.rows = 13;
    ta.setAttribute('aria-label', 'The post text. You can edit it before sending.');
    ta.dir = lang === 'ar' ? 'rtl' : 'ltr';
    card.appendChild(ta);
    var acts = el('div', 'q-who-acts q-post-acts');
    var copy = el('button', 'q-ghost', 'Copy text'); copy.type = 'button';
    var send = el('button', 'q-cta', 'Send on WhatsApp'); send.type = 'button';
    acts.appendChild(copy); acts.appendChild(send); card.appendChild(acts);
    var note = el('p', 'q-who-note q-post-note'); note.setAttribute('aria-live', 'polite'); card.appendChild(note);
    box.appendChild(dim); box.appendChild(card);
    function writeText() {
      ta.value = caption(c, agentOn.checked ? { name: nameIn.value, phone: phoneIn.value } : null, !!(incOn && incOn.checked), lang);
      send.disabled = !ta.value || (polysOf(ctx.u).length > 0 && !file);
      ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px';   /* the whole text in view, the incentive too */
    }
    agentOn.addEventListener('change', function () {
      agentBox.hidden = !agentOn.checked;
      saveAgent({ on: agentOn.checked, name: nameIn.value, phone: phoneIn.value }); writeText();
      if (agentOn.checked && !phoneIn.value) phoneIn.focus();
    });
    [nameIn, phoneIn].forEach(function (i) { i.addEventListener('input', function () { saveAgent({ on: agentOn.checked, name: nameIn.value, phone: phoneIn.value }); writeText(); }); });
    copy.addEventListener('click', function () {
      if (copyText(ta.value)) { note.textContent = 'Copied. Paste it into WhatsApp.'; return; }
      ta.focus(); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      note.textContent = ok ? 'Copied. Paste it into WhatsApp.' : 'Select the text above and copy it.';
    });
    send.addEventListener('click', function () {
      if (send.disabled) return;
      var copied = copyText(ta.value);
      if (file && handheld() && canShare({ files: [file] })) {
        var payload = canShare({ files: [file], text: ta.value }) ? { files: [file], text: ta.value } : { files: [file] };
        leave('start');
        navigator.share(payload).then(function () {
          leave('ok');
          note.textContent = copied ? 'Sent to the share sheet. If WhatsApp shows the picture without the text, paste it: it is copied.' : 'Sent to the share sheet.';
        }, function (e) {
          if (e && e.name === 'AbortError') { leave('no'); note.textContent = 'Not sent.'; return; }
          leave('ok'); saveFile(file); note.textContent = 'The share sheet did not open, so the picture was saved and the text copied.';
        });
        return;
      }
      try { root.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(ta.value), '_blank', 'noopener'); } catch (e) {}
      leave('ok');
      if (file) { saveFile(file); note.textContent = 'WhatsApp opened with the text. The picture is saved: attach it there.'; }
    });
    function close() {
      box.classList.remove('in');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); if (fileUrl) URL.revokeObjectURL(fileUrl); }, 300);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    xb.addEventListener('click', close); dim.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    writeText();
    shot.appendChild(el('p', 'q-who-note', 'Making the picture…'));
    picture(c, lang).then(function (blob) {
      file = new File([blob], ctx.p.name.replace(/\s*·\s*/g, ' - ') + ' - ' + ctx.unitName + (lang === 'ar' ? ' - Arabic' : '') + '.jpg', { type: 'image/jpeg' });
      fileUrl = URL.createObjectURL(blob);
      shot.textContent = '';
      var im = el('img'); im.src = fileUrl; im.alt = 'The picture that goes with the post: the unit on its floor, and the project';
      shot.appendChild(im);
      writeText();
    }, function (e) {
      shot.textContent = '';
      shot.appendChild(el('p', 'q-who-note', 'The picture could not be made: ' + e.message + '. The text can still be sent.'));
      file = null; send.disabled = !ta.value;
    });
    document.body.appendChild(box);
    void box.offsetWidth;
    box.classList.add('in');
    xb.focus();
  }

  /* ================================================================ the offer PDF (Main Marks js/pdf.js) */
  var loaded = {};
  function script(src) {
    if (!loaded[src]) loaded[src] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src + '?v=' + V;
      s.onload = ok; s.onerror = function () { delete loaded[src]; no(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  function bytes(src) { return fetch(src + '?v=' + V).then(function (r) { if (!r.ok) throw new Error('Could not load ' + src); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); }); }
  function base64(u8) { var s = '', CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
  var FONTS = [['light', 'Montserrat-Light.ttf', 'MontLight'], ['normal', 'Montserrat-Regular.ttf', 'Mont'], ['medium', 'Montserrat-Medium.ttf', 'MontMedium'],
    ['semi', 'Montserrat-SemiBold.ttf', 'MontSemi'], ['serif', 'CormorantGaramond-SemiBold.ttf', 'CormorantSemi']];
  var FONTS_AR = [['normal', 'IBMPlexSansArabic-Regular.ttf', 'PlexArabic'], ['medium', 'IBMPlexSansArabic-Medium.ttf', 'PlexArabicMedium'],
    ['semi', 'IBMPlexSansArabic-SemiBold.ttf', 'PlexArabicSemi']];
  var fontCache = {};
  function faces(list, lg) {
    if (!fontCache[lg]) {
      fontCache[lg] = Promise.all(list.map(function (f) { return bytes('vendor/fonts/' + f[1]).then(function (u8) { return { lang: lg, weight: f[0], file: f[1], family: f[2], base64: base64(u8) }; }); }));
      fontCache[lg].catch(function () { delete fontCache[lg]; });
    }
    return fontCache[lg];
  }
  function fonts(lang) {
    if (lang !== 'ar') return faces(FONTS, 'en');
    return Promise.all([faces(FONTS, 'en'), faces(FONTS_AR, 'ar'), ELI.arabic ? Promise.resolve() : script('js/arabic.js')]).then(function (r) { return r[0].concat(r[1]); });
  }
  /* a picture for the PDF: a photo as JPEG; a logo (SVG) drawn to a PNG, white, or in one colour for a white page */
  function photo(src, maxW) {
    return loadImage(src).then(function (im) {
      var k = Math.min(1, (maxW || 1600) / im.naturalWidth), cv = document.createElement('canvas');
      cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
      var x = cv.getContext('2d'); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
      return { data: cv.toDataURL('image/jpeg', 0.86), format: 'JPEG', w: cv.width, h: cv.height, key: src + '@' + cv.width };
    });
  }
  function logoPng(src, colour) {
    return loadImage(raster(src)).then(function (im) {
      var w = 1400, h = Math.round(w * im.naturalHeight / im.naturalWidth), cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      if (colour) { x.globalCompositeOperation = 'source-in'; x.fillStyle = colour; x.fillRect(0, 0, w, h); }
      return { data: cv.toDataURL('image/png'), format: 'PNG', w: w, h: h, key: src + '#' + (colour || 'w') };
    });
  }

  var C = { primary: NAVY, ground: NAVY, text: '#1B2232', grey: '#5B6475', rule: '#DCE1EA',
    primaryTint: '#EEF1F7', accentTint: '#F1F8E6', years: ['#F1F8E6', '#EEF1F7'], yearRule: NAVY, tableRule: '#DCE1EA', tableBorder: '#9AA6BD', totalFill: '#EEF1F7', rentFill: '#DDEFC2' };

  function makePdf(c, lang) {
    lang = lang === 'ar' ? 'ar' : 'en';
    var ctx = c.ctx, p = ctx.p, l = ctx.l, fl = ctx.pl;
    var linePic = 'img/line-' + p.id + '-' + l.id + '.jpg';
    return script('vendor/jspdf.umd.min.js').then(function () {
      return Promise.all([fonts(lang), photo(p.card), photo(linePic).catch(function () { return photo(p.offerPic || p.card); }), p.location ? photo(p.location, 1080) : Promise.resolve(null),
        photo(fl.img, 2200), logoPng(p.logo), logoPng(p.logo, NAVY), logoPng('img/brand-logo.svg'), logoPng('img/brand-logo.svg', NAVY)]);
    }).then(function (g) {
      var doc = draw({ jsPDF: root.jspdf.jsPDF, fonts: g[0], lang: lang, arabic: ELI.arabic,
        art: { cover: g[1], render: g[2], map: g[3], plan: g[4], logoW: g[5], logoN: g[6], brandW: g[7], brandN: g[8] }, c: c, date: new Date() });
      var name = p.name.replace(/\s*·\s*/g, ' - ') + ' - ' + ctx.use[0] + ' ' + ctx.unitName + ' - offer' + (lang === 'ar' ? ' - Arabic' : '') + '.pdf';
      return { blob: doc.output('blob'), name: name, pages: doc.getNumberOfPages() };
    });
  }

  /* jsPDF's own Arabic parser drops letters (Qomor, 2026-08-14): js/arabic.js shapes the text, and this turns jsPDF's
     parser off for the document (Main Marks pdf.js disarm) */
  function disarm(doc, jsPDF) {
    var ev = doc.internal && doc.internal.events;
    if (ev && typeof ev.getTopics === 'function') {
      var topics = ev.getTopics() || {};
      Object.keys(topics.preProcessText || {}).forEach(function (k) { ev.unsubscribe(k); });
    }
    var parser = jsPDF.API && jsPDF.API.__arabicParser__;
    var original = parser && parser.processArabic;
    if (parser) parser.processArabic = function (a) { return typeof a === 'string' ? a : (a && a.text); };
    var text = doc.text.bind(doc);
    doc.text = function (s, x, y, o) { return text(s, x, y, Object.assign({}, o || {}, { isInputVisual: true, isOutputVisual: true })); };
    return function () { if (parser && original) parser.processArabic = original; };
  }

  function draw(o) {
    var c = o.c, ctx = c.ctx, p = ctx.p, l = ctx.l, fl = ctx.pl, u = ctx.u, s = c.s, plan = c.pl, art = o.art, when = o.date;
    var T = words(o.lang, ctx), RTL = T.ar, A = o.arabic;
    /* 12 Dec 2026, his rule (as Main Marks): the header and the footer of every page are ALWAYS English and read left to
       right, in the Arabic PDF too. EN = the English words; { abs: true } keeps a line where it is written */
    var EN = words('en', ctx);
    if (RTL) { T.sqm = function (v) { return m2(v) + ' متر مربع'; }; T.area = T.sqm(u.m2) + (u.outM2 ? ' + ' + T.sqm(u.outM2) + ' خارجي' : ''); }
    if (!s || !(ctx.price > 0)) throw new Error('No price, so no offer.');
    if (RTL && !A) throw new Error('An Arabic offer needs js/arabic.js.');
    var doc = new o.jsPDF({ unit: 'pt', format: 'a4', compress: true });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 40;
    var fam = {}, arFam = {};
    o.fonts.forEach(function (f) { doc.addFileToVFS(f.file, f.base64); doc.addFont(f.file, f.family, 'normal'); if (f.lang === 'ar') arFam[f.weight] = f.family; else fam[f.weight] = f.family; });
    var undo = RTL ? disarm(doc, o.jsPDF) : function () {};
    doc.setProperties({ title: p.name + ' — ' + ctx.use[0].toLowerCase() + ' ' + ctx.unitName + (RTL ? ' (Arabic)' : ''), subject: ctx.use[0] + ' offer', creator: (CONFIG.brand.name || 'Eliwah Group') + ' app' });
    /* mirrored for Arabic: a box's left edge and a point's x, reflected; pictures are placed, never mirrored */
    function mx(x, w) { return RTL ? W - x - (w || 0) : x; }
    function px(x) { return RTL ? W - x : x; }
    function R(x, y, w, h, st) { doc.rect(mx(x, w), y, w, h, st); }
    function RR(x, y, w, h, r, st) { doc.roundedRect(mx(x, w), y, w, h, r, r, st); }
    function Ln(x1, y1, x2, y2) { doc.line(px(x1), y1, px(x2), y2); }
    function fill(h) { doc.setFillColor(h); }
    function ink(h) { doc.setTextColor(h); }
    function stroke(h, w) { doc.setDrawColor(h); doc.setLineWidth(w); }
    /* THE FONT IS CHOSEN PER STRING (Main Marks pdf.js): Arabic letters take Plex Arabic, anything else Montserrat */
    var AR_OF = { light: 'normal', normal: 'normal', medium: 'medium', semi: 'semi', serif: 'semi' }, role = 'normal', size = 10;
    function font(k, sz) { role = k; size = sz; }
    function isAr(t) { return !!A && A.hasArabic(String(t)); }
    function use(t) {
      var ar = isAr(t);
      doc.setFont(ar ? arFam[AR_OF[role]] : fam[role], 'normal');
      doc.setFontSize(ar && role === 'serif' ? size * 0.8 : size);
      return { ar: ar, text: ar ? A.forPdf(String(t)) : String(t) };
    }
    function put(t, x, y, op) {
      op = op || {};
      var f = use(t), align = op.align || 'left';
      if (RTL && !op.abs) { x = W - x; align = align === 'left' ? 'right' : align === 'right' ? 'left' : align; }
      doc.text(f.text, x, y, { align: align, charSpace: f.ar ? 0 : (op.charSpace || 0) });
    }
    function width(t) { var f = use(t); return doc.getTextWidth(f.text); }
    function caps(t, x, y, sz, col, op) { op = op || {}; var ar = isAr(t); font(op.weight || 'semi', ar ? sz + 1.5 : sz); ink(col); put(ar ? t : String(t).toUpperCase(), x, y, { charSpace: sz * 0.14, align: op.align }); }
    function label(t, x, y) { caps(t, x, y, 6.8, C.grey, { weight: 'medium' }); }
    function alpha(a, fn) { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: a, 'stroke-opacity': a })); fn(); doc.restoreGraphicsState(); }
    function clipped(x, y, w, h, fn) { doc.saveGraphicsState(); doc.rect(x, y, w, h, null); doc.clip(); doc.discardPath(); fn(); doc.restoreGraphicsState(); }
    function image(im, x, y, w, h) { doc.addImage(im.data, im.format, x, y, w, h, im.key, 'FAST'); }
    function cover(im, x, y, w, h, fx, fy) { var sc = Math.max(w / im.w, h / im.h), dw = im.w * sc, dh = im.h * sc; clipped(x, y, w, h, function () { image(im, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh); }); }
    function contain(im, x, y, w, h) { var sc = Math.min(w / im.w, h / im.h), dw = im.w * sc, dh = im.h * sc; image(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }
    function poly(pts, style) { var d = []; for (var i = 1; i < pts.length; i++) d.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]); doc.lines(d, pts[0][0], pts[0][1], [1, 1], style, true); }
    /* the heading face: Cormorant, the brand's display; a title with figures in Montserrat (a serif's old-style figures) */
    function display(t, sz) { if (/\d/.test(t) && !isAr(t)) font('medium', sz * 0.74); else font(isAr(t) ? 'semi' : 'serif', isAr(t) ? sz * 0.8 : sz); }
    var polys = polysOf(u), codes = u.multi || [ctx.unitName];
    var TOTAL = 5;

    /* Main Marks' footer, every page but the cover: the company's mark at the reading start, the project's in the
       middle, the line and the page at the end. Build 12 fix (his word: "the footer overlaps"): each mark has a fixed
       height and sits UNDER the rule, which is set higher (it had run through the Eliwah mark, 35 pt tall) */
    function footer(n) {
      var ry = H - 52;
      stroke(C.text, 0.6); Ln(M, ry, W - M, ry);
      var bh = 22, bw = bh * art.brandN.w / art.brandN.h;
      image(art.brandN, M, ry + 9, bw, bh);
      var lh = 15, lw = lh * art.logoN.w / art.logoN.h; if (lw > 80) { lw = 80; lh = lw * art.logoN.h / art.logoN.w; }
      image(art.logoN, (W - lw) / 2, ry + 9 + (bh - lh) / 2, lw, lh);
      font('normal', 7.8); ink(C.text);
      put(EN.line + '      ' + n + ' / ' + TOTAL, W - M, ry + 9 + bh / 2 + 2.8, { align: 'right', abs: true });
    }
    function head(title, sub) {
      fill('#FFFFFF'); doc.rect(0, 0, W, H, 'F');
      display(title, 30); ink(C.primary); put(title, M, 62);
      if (sub) { font('normal', 10.5); ink(C.grey); put(sub, M, 82); }
    }
    var L8 = RTL ? {
      unitCode: 'رقم الوحدة', units: 'الوحدات', use: 'الاستخدام', floor: 'الدور', area: 'المساحة', indoor: 'المساحة الداخلية', outdoor: 'المساحة الخارجية',
      price: 'السعر', totalPrice: 'السعر الإجمالي', perM: 'سعر المتر', thisUnit: 'هذه الوحدة: ' + ctx.unitName, theseUnits: 'الوحدات في هذا العرض: ' + ctx.unitName,
      notMarked: ctx.unitName + ' غير محددة على المسقط بعد', together: codes.length + ' وحدات في عرض واحد: السعر والمساحة إجماليهما',
      planT: 'خطة السداد', priceAfter: 'السعر بعد الخصم', priceOnly: 'السعر', offSub: function (o2, v) { return 'خصم ' + o2 + '% على المتبقي ' + v; }, noOff: 'بدون خصم على هذه الخطة',
      down: 'المقدم', thenBulks: function (n) { return n === 1 ? 'ثم دفعة واحدة' : n === 2 ? 'ثم دفعتان' : 'ثم ' + n + ' دفعات'; }, onSign: 'عند التعاقد', every3: 'كل 3 أشهر',
      instOver: function (n, y) { return n + ' قسطاً على ' + y + ' سنوات'; }, sPrice: 'السعر', sHow: 'طريقة السداد', sRent: 'العائد الإيجاري لك', assumed: 'كيف تُسدد هذه الخطة',
      list: 'سعر القائمة', paidBefore: 'المدفوع قبل الأقساط', paidBeforeSub: 'المقدم والدفعات', discount: 'الخصم', planTotal: 'إجمالي الخطة',
      downSub: function (pc, d) { return pc + '% من سعر القائمة · ' + d; }, bulk: function (m) { return 'دفعة ' + afterAr(m); },
      inst: function (n) { return n + ' قسطاً ربع سنوي'; }, instSub: function (a, b, last) { return 'من ' + a + ' إلى ' + b + (last ? ' · الأخير ' + last : ''); },
      each: function (v) { return v + ' للقسط'; }, rentRow: function (pc) { return 'عائد إيجاري ' + pc + '% من سعر القائمة سنوياً'; },
      rentSub: function (y, ds) { return 'في نهاية كل سنة من أول ' + y + ' سنوات · ' + ds; }, aYear: function (v) { return v + ' سنوياً'; }, rentAll: 'إجمالي العائد الإيجاري',
      notes: function (d, off, wait) { return ['تُسدد الأقساط كل 3 أشهر.'].concat(off ? ['يُطبق الخصم على المتبقي بعد المقدم والدفعات.'] : []).concat(wait ? ['لا أقساط خلال أول 3 سنوات.'] : []); },
      schedT: 'جدول السداد', schedSub: function (d) { return 'كل الدفعات، من تاريخ العرض ' + d + '.'; }, cols: { year: 'السنة', due: 'تاريخ الاستحقاق', what: 'الدفعة', amt: 'المبلغ (جنيه)' },
      year: function (y) { return 'السنة ' + y; }, rowDown: 'المقدم', rowBulk: 'دفعة', rowInst: function (n, of) { return 'القسط ' + n + ' من ' + of; },
      rentLine: function (v, y) { return 'العائد الإيجاري لك: ' + v + ' في نهاية كل سنة من أول ' + y + ' سنوات.'; },
      sMaint: 'الصيانة', maint: function (pc) { return 'الصيانة ' + pc + '% من سعر القائمة'; }, maintSub: function (d) { return 'دفعة واحدة قبل التسليم بسنة · ' + d; },
      payable: 'إجمالي المستحق مع الصيانة', rowMaint: function (pc) { return 'الصيانة ' + pc + '%'; },
      rowRent: function (pc) { return 'عائد إيجاري لك ' + pc + '%'; }
    } : {
      unitCode: 'Unit code', units: 'Units', use: 'Use', floor: 'Floor', area: 'Area', indoor: 'Indoor area', outdoor: 'Outdoor area',
      price: 'List price', totalPrice: 'Total list price', perM: 'Price per m²', thisUnit: 'This ' + ctx.use[0].toLowerCase() + ', ' + ctx.unitName, theseUnits: 'The ' + ctx.use[1] + ' in this offer: ' + ctx.unitName,
      notMarked: ctx.unitName + ' is not marked on the plan yet', together: codes.length + ' ' + ctx.use[1] + ' offered as one: the price and the area are their totals',
      planT: 'Payment plan', priceAfter: 'Price after discount', priceOnly: 'Price', offSub: function (o2, v) { return o2 + '% off the remaining ' + v; }, noOff: 'No discount on this plan',
      down: 'Down payment', thenBulks: function (n) { return 'Then ' + n + ' bulk payment' + (n === 1 ? '' : 's'); }, onSign: 'On signing', every3: 'Every 3 months',
      instOver: function (n, y) { return n + ' instalments over ' + y + ' years'; }, sPrice: 'The price', sHow: 'How it is paid', sRent: 'Rent income to you', assumed: 'How this plan works',
      list: 'List price', paidBefore: 'Paid before the instalments', paidBeforeSub: 'Down payment and bulk payments', discount: 'Discount', planTotal: 'Plan total',
      downSub: function (pc, d) { return pc + '% of the list price · ' + d; }, bulk: function (m) { return 'Bulk payment, ' + after(m); },
      inst: function (n) { return n + ' quarterly instalments'; }, instSub: function (a, b, last) { return a + ' to ' + b + (last ? ' · last ' + last : ''); },
      each: function (v) { return v + ' each'; }, rentRow: function (pc) { return 'Rent income, ' + pc + '% of the list price a year'; },
      rentSub: function (y, ds) { return 'At the end of each of the first ' + y + ' years · ' + ds; }, aYear: function (v) { return v + ' a year'; }, rentAll: 'Rent income in all',
      notes: function (d, off, wait) { return ['Instalments are paid every 3 months.'].concat(off ? ['The discount applies to what remains after the down payment and the bulk payments.'] : []).concat(wait ? ['No instalment is due for the first 3 years.'] : []); },
      schedT: 'Payment schedule', schedSub: function (d) { return 'Every payment, from the offer date of ' + d + '.'; }, cols: { year: 'Year', due: 'Due date', what: 'Payment', amt: 'Amount (EGP)' },
      year: function (y) { return 'Year ' + y; }, rowDown: 'Down payment', rowBulk: 'Bulk payment', rowInst: function (n, of) { return 'Instalment ' + n + ' of ' + of; },
      rentLine: function (v, y) { return 'Rent income to you: ' + v + ' at the end of each of the first ' + y + ' years.'; },
      sMaint: 'Maintenance', maint: function (pc) { return 'Maintenance, ' + pc + '% of the list price'; }, maintSub: function (d) { return 'One payment, one year before delivery · ' + d; },
      payable: 'Total payable with maintenance', rowMaint: function (pc) { return 'Maintenance ' + pc + '%'; },
      rowRent: function (pc) { return 'Rent income to you ' + pc + '%'; }
    };

    /* ============ 1. cover: the project's render, the logo and the line in the panel, the unit and the date ============ */
    /* 13 Dec 2026, his word: the cover is the project card render (the mall), page 2 the render of the unit's type.
       The render is shown WHOLE, the full width at its own shape; the panel under it closes up to make room. */
    var PHT = Math.min(500, Math.round(W * art.cover.h / art.cover.w)), SQ = PHT > 404 ? (H - 78 - PHT) / (H - 78 - 404) : 1;
    fill(C.ground); doc.rect(0, 0, W, H, 'F');
    cover(art.cover, 0, 0, W, PHT, 0.5, 0.5);
    fill(LIME); doc.rect(0, PHT, W, 3, 'F');
    var BOXW = 400, BOXH = 100 * SQ, BOXY = PHT + 56 * SQ, fit = Math.min(BOXW / art.logoW.w, BOXH / art.logoW.h);
    image(art.logoW, (W - art.logoW.w * fit) / 2, BOXY + (BOXH - art.logoW.h * fit) / 2, art.logoW.w * fit, art.logoW.h * fit);
    var csub = RTL ? T.line + ' · ' + T.lineKind : String(T.line + ' · ' + T.lineKind).toUpperCase();
    font('light', 20);
    var csz = Math.min(RTL ? 20 : 24, 20 * (W - 2 * (M + 10)) / (width(csub) + csub.length * 1.5));
    font('light', csz); ink('#FFFFFF'); put(csub, W / 2, BOXY + BOXH + 40 * SQ, { align: 'center', charSpace: 1.5 });
    var uy0 = PHT + 300 * SQ, tsz = 34;
    font('normal', tsz); while (width(T.title) > W - 2 * M - 20 && tsz > 16) { tsz -= 2; font('normal', tsz); }
    ink('#FFFFFF'); put(T.title, M + 10, uy0);
    font('light', 11); put([T.floor, T.area].join('   ·   '), M + 10, uy0 + 24);
    put(T.long(when), W - M - 10, uy0 + 24, { align: 'right' });
    alpha(0.6, function () { stroke('#FFFFFF', 0.6); Ln(M + 10, H - 78, W - M - 10, H - 78); });
    var cbw = 92, cbh = cbw * art.brandW.h / art.brandW.w; image(art.brandW, M + 10, H - 50 - cbh / 2, cbw, cbh);
    font('medium', 8); ink('#FFFFFF');
    put(String(EN.place).toUpperCase() + ' /', W - M - 10, H - 53, { align: 'right', charSpace: 0.6, abs: true });
    put(String(EN.where).toUpperCase(), W - M - 10, H - 42, { align: 'right', charSpace: 0.6, abs: true });

    /* ============ 2. the project, and where it is ============ */
    doc.addPage();
    fill('#FFFFFF'); doc.rect(0, 0, W, H, 'F');
    var PW = W - 2 * M;
    var mlw = 216, mlh = mlw * art.logoN.h / art.logoN.w; if (mlh > 62) { mlh = 62; mlw = mlh * art.logoN.w / art.logoN.h; }
    image(art.logoN, (W - mlw) / 2, 30, mlw, mlh);
    var ry = 30 + mlh + 26;
    stroke(C.text, 0.8); Ln(M, ry, W - M, ry); Ln(M, ry + 46, W - M, ry + 46);
    font('medium', 10.5); ink(C.text);
    put(String(EN.place).toUpperCase() + ' /', M, ry + 19, { abs: true }); put(String(EN.where).toUpperCase(), M, ry + 34, { abs: true });
    put(String(EN.kind).toUpperCase(), W - M, ry + 27, { align: 'right', abs: true });
    var ry2 = ry + 62, rh = art.map ? 210 : 330;
    var facts0 = T.facts.slice(0, 4), fy0 = ry2 + rh + 34;
    /* 13 Dec 2026 (his word: 9MC's PDF picture = its project card render): a render that is not a wide strip is shown
       WHOLE, the full width of the page at its own shape (never cropped); under it the location map, square, beside
       the facts in two rows of two. Arabic mirrors the row: the map on the right. */
    var tallR = art.render.h / art.render.w > 0.7;   /* the card renders are 0.83; the wide PDF pictures (East, Circle) 0.63 keep their strip */
    if (tallR) {
      var BOT = H - 70, ROWMIN = 130, rw = PW, rhT = PW * art.render.h / art.render.w;
      if (ry2 + rhT + 20 + ROWMIN > BOT) { rhT = BOT - ROWMIN - 20 - ry2; rw = rhT * art.render.w / art.render.h; }
      image(art.render, M + (PW - rw) / 2, ry2, rw, rhT);
      var rowT = ry2 + rhT + 20, rowH = BOT - rowT, side = art.map ? rowH : 0, gapS = art.map ? 20 : 0;
      if (art.map) contain(art.map, RTL ? W - M - side : M, rowT, side, side);
      var lx = function (x) { return x; };   /* Ln mirrors Arabic itself */
      var FX = M + side + gapS, FW = PW - side - gapS, cwF = FW / 2, chF = rowH / 2;
      stroke(C.rule, 0.6);
      [0, 1, 2].forEach(function (k) { Ln(lx(FX), rowT + k * chF, lx(FX + FW), rowT + k * chF); });
      facts0.forEach(function (f, i) {
        var xx = FX + (i % 2) * cwF + (i % 2 ? 10 : 0), yy = rowT + Math.floor(i / 2) * chF + chF / 2 - 14;
        label(f.k, xx, yy + 2);
        font('semi', 9.5); ink(C.primary);
        var lines = [], cur = '';
        String(f.v).split(' ').forEach(function (w2) { var t2 = cur ? cur + ' ' + w2 : w2; if (cur && width(t2) > cwF - 18) { lines.push(cur); cur = w2; } else cur = t2; });
        if (cur) lines.push(cur);
        lines.slice(0, 2).forEach(function (ln, k) { put(ln, xx, yy + 18 + k * 12); });
      });
      stroke(C.rule, 0.6); Ln(lx(FX + cwF), rowT + 8, lx(FX + cwF), rowT + rowH - 8);
      facts0 = [];
    } else {
      /* the type's render (16:9), whole at the page's width: its own height, never cropped */
      rh = Math.min(art.map ? 300 : 360, PW * art.render.h / art.render.w);
      var rw2 = rh * art.render.w / art.render.h;
      image(art.render, M + (PW - rw2) / 2, ry2, rw2, rh);
      fy0 = ry2 + rh + 34;
    }
    if (facts0.length) {
      var fw = PW / facts0.length;
      stroke(C.rule, 0.6); Ln(M, fy0 - 16, M + PW, fy0 - 16);
      facts0.forEach(function (f, i) {
        var xx = M + i * fw;
        if (i) { stroke(C.rule, 0.6); Ln(xx - 8, fy0 - 6, xx - 8, fy0 + 40); }
        label(f.k, xx, fy0 + 2);
        font('semi', 9); ink(C.primary);
        var lines = [], cur = '';
        String(f.v).split(' ').forEach(function (w2) { var t2 = cur ? cur + ' ' + w2 : w2; if (cur && width(t2) > fw - 18) { lines.push(cur); cur = w2; } else cur = t2; });
        if (cur) lines.push(cur);
        lines.slice(0, 3).forEach(function (ln, k) { put(ln, xx, fy0 + 17 + k * 11); });
      });
      stroke(C.rule, 0.6); Ln(M, fy0 + 50, M + PW, fy0 + 50);
    }
    if (art.map && !tallR) { var my0 = fy0 + 66; contain(art.map, M, my0, PW, H - 70 - my0); }
    footer(2);

    /* ============ 3. your unit (or units): on the floor, lit, close up, with the facts ============ */
    doc.addPage();
    head(T.title, [T.floor, p.name, T.line].join(' · '));
    var dy0 = 106, fwid = W - 2 * M - 12;
    var dw = fwid, dh = dw * fl.h / fl.w;
    if (dh > 300) { dh = 300; dw = dh * fl.w / fl.h; }
    var dx0 = (W - dw) / 2;
    image(art.plan, dx0, dy0, dw, dh);
    stroke(C.rule, 0.8); doc.rect(dx0, dy0, dw, dh, 'S');
    var bb = null;
    polys.forEach(function (pg) {
      var pts = pg.map(function (q) { return [dx0 + q[0] / fl.w * dw, dy0 + q[1] / fl.h * dh]; });
      alpha(0.45, function () { fill(LIME); poly(pts, 'F'); });
      stroke(LIME_INK, 1.6); poly(pts, 'S');
      pg.forEach(function (q) { bb = bb ? [Math.min(bb[0], q[0]), Math.min(bb[1], q[1]), Math.max(bb[2], q[0]), Math.max(bb[3], q[1])] : [q[0], q[1], q[0], q[1]]; });
    });
    var k0 = dy0 + dh + 18;
    /* 12 Dec 2026, his word (nothing that reads as unfinished): the key only when the unit is drawn on the plan */
    if (polys.length) {
      alpha(0.45, function () { fill(LIME); R(M, k0, 16, 11, 'F'); });
      stroke(LIME_INK, 1.4); R(M, k0, 16, 11, 'S');
      font('medium', 9); ink(C.text); put(u.multi ? L8.theseUnits : L8.thisUnit, M + 24, k0 + 8.5);
    }
    var zy = k0 + 30, zs = 250, facX = M;
    if (bb) {
      var cxu = (bb[0] + bb[2]) / 2, cyu = (bb[1] + bb[3]) / 2, span = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * (u.multi ? 1.5 : 2.6);
      span = Math.max(span, Math.min(fl.w, fl.h) * 0.22);
      var zx = mx(M, zs), zk = zs / span, ox = zx - (cxu - span / 2) * zk, oy = zy - (cyu - span / 2) * zk;
      fill('#FFFFFF'); doc.rect(zx, zy, zs, zs, 'F');
      clipped(zx, zy, zs, zs, function () {
        image(art.plan, ox, oy, fl.w * zk, fl.h * zk);
        polys.forEach(function (pg) {
          var zp = pg.map(function (q) { return [ox + q[0] * zk, oy + q[1] * zk]; });
          alpha(0.45, function () { fill(LIME); poly(zp, 'F'); });
          stroke(LIME_INK, 2); poly(zp, 'S');
        });
      });
      stroke(C.rule, 0.8); doc.rect(zx, zy, zs, zs, 'S');
      facX = M + zs + 28;
    }
    var many = !!u.multi;
    var facts = [[many ? L8.units : L8.unitCode, ctx.unitName], [L8.use, T.use], [L8.floor, T.floor], [u.outM2 ? L8.indoor : L8.area, T.sqm(u.m2)]]
      .concat(u.outM2 ? [[L8.outdoor, T.sqm(u.outM2)]] : []).concat([[many ? L8.totalPrice : L8.price, T.egp(ctx.price)]])
      .concat(u.outM2 ? [] : [[L8.perM, T.egp(ctx.price / u.m2)]]);
    var fcw = W - M - 12 - facX;
    facts.forEach(function (f, i) {
      var yy = zy + i * 36;
      label(f[0], facX, yy + 10);
      var vs = 12.5; font('semi', vs); while (width(f[1]) > fcw && vs > 8) { vs -= 0.5; font('semi', vs); }
      ink(C.primary); put(f[1], facX, yy + 26);
      if (i < facts.length - 1) { stroke(C.rule, 0.5); Ln(facX, yy + 33, facX + fcw, yy + 33); }
    });
    if (many) { font('normal', 8); ink(C.grey); put(L8.together + '.', facX, zy + facts.length * 36 + 8); }
    footer(3);

    /* ============ 4. the plan ============ */
    doc.addPage();
    head(L8.planT, T.plan(plan));
    var bulks = s.rows.filter(function (r) { return r.kind === 'bulk'; });
    var cards = [[s.off ? L8.priceAfter : L8.priceOnly, T.egp(s.total), s.off ? L8.offSub(plan.rest.off, T.egp(s.remaining)) : L8.noOff],
      [L8.down, T.egp(s.down), bulks.length ? L8.thenBulks(bulks.length) : L8.onSign],
      [L8.every3, T.egp(s.each), L8.instOver(s.quarters, plan.rest.years)]];
    var cgap = 10, cwid = (W - 2 * M - 12 - (cards.length - 1) * cgap) / cards.length, cy0 = 104;
    cards.forEach(function (cd, i) {
      var xx = M + i * (cwid + cgap);
      fill(i === 0 ? C.primary : '#FFFFFF'); stroke(i === 0 ? C.primary : C.rule, 0.8);
      RR(xx, cy0, cwid, 82, 8, 'FD');
      caps(cd[0], xx + 14, cy0 + 22, 6.6, i === 0 ? LIME : C.grey, { weight: 'medium' });
      var vs = 15; font('semi', vs); while (width(cd[1]) > cwid - 26 && vs > 9) { vs -= 0.5; font('semi', vs); }
      ink(i === 0 ? '#FFFFFF' : C.primary); put(cd[1], xx + 14, cy0 + 48);
      var ss = 7.6; font('normal', ss); while (width(cd[2]) > cwid - 26 && ss > 6) { ss -= 0.25; font('normal', ss); }
      ink(i === 0 ? '#D5DCEA' : C.grey); put(cd[2], xx + 14, cy0 + 66);
    });
    var RX = W - M - 12, ly = cy0 + 120;
    function row(lb, sub, v, op) {
      op = op || {};
      var tall = (sub ? 12.5 : 0) + 29;
      if (op.highlight) { fill(C.accentTint); RR(M - 10, ly - 17, RX - M + 20, tall, 7, 'F'); fill(LIME); R(M - 10, ly - 17, 3.5, tall, 'F'); }
      font(op.bold || op.highlight ? 'semi' : 'normal', op.highlight ? 11.5 : op.bold ? 11 : 10); ink(op.colour || C.text); put(lb, M, ly);
      if (op.highlight) font('semi', 14);
      put(v, RX, ly + (op.highlight ? 1 : 0), { align: 'right' });
      var hh = 0; if (sub) { font('normal', 8); ink(C.grey); put(sub, M, ly + 12.5); hh = 12.5; }
      ly += hh + 12;
      if (!op.highlight) { stroke(C.rule, op.bold ? 1 : 0.5); Ln(M, ly - 3, RX, ly - 3); }
      ly += op.highlight ? 17 : 15;
    }
    function section(t) { caps(t, M, ly - 8, 7.2, C.primary); ly += 12; }
    section(L8.sPrice);
    row(L8.list, null, T.egp(ctx.price));
    if (s.off) {
      row(L8.paidBefore, L8.paidBeforeSub, T.egp(ctx.price - s.remaining));
      row(L8.discount, L8.offSub(plan.rest.off, T.egp(s.remaining)), '− ' + T.egp(s.off), { highlight: true, colour: LIME_INK });
      row(L8.priceAfter, null, T.egp(s.total), { bold: true, colour: C.primary });
    } else row(L8.priceOnly, null, T.egp(s.total), { bold: true, colour: C.primary });
    ly += 8;
    section(L8.sHow);
    row(L8.down, L8.downSub(plan.down, T.day(s.rows[0].date)), T.egp(s.down));
    bulks.forEach(function (r) { row(L8.bulk(r.month), L8.downSub(Math.round(r.amount / ctx.price * 1000) / 10, T.day(r.date)), T.egp(r.amount)); });
    var qs = s.rows.filter(function (r) { return r.kind === 'quarter'; }), lastQ = qs[qs.length - 1];
    row(L8.inst(s.quarters), L8.instSub(T.day(qs[0].date), T.day(lastQ.date), lastQ.amount !== s.each ? T.egp(lastQ.amount) : ''), L8.each(T.egp(s.each)));
    row(L8.planTotal, null, T.egp(s.total), { bold: true, colour: C.primary });
    if (s.rent) {
      ly += 8;
      section(L8.sRent);
      row(L8.rentRow(s.rent.pct), L8.rentSub(s.rent.years, s.rent.dates.map(T.mon).join(RTL ? '، ' : ', ')), L8.aYear(T.egp(s.rent.each)));
      row(L8.rentAll, null, T.egp(s.rent.each * s.rent.years), { bold: true, colour: C.primary });
    }
    if (s.maint) {
      ly += 8;
      section(L8.sMaint);
      row(L8.maint(s.maint.pct), L8.maintSub(T.day(s.maint.date)), T.egp(s.maint.amount));
      row(L8.payable, null, T.egp(s.payable), { bold: true, colour: C.primary });
    }
    var notes = L8.notes(T.day(when), !!s.off, plan.rest.firstMonth > 3);
    if (u.multi) notes.push(L8.together + '.');
    ly += 6;
    fill(C.primaryTint); RR(M - 10, ly - 12, RX - M + 20, 26 + notes.length * 12, 7, 'F');
    caps(L8.assumed, M, ly + 2, 6.8, C.primary);
    font('normal', 8.2); ink(C.text);
    notes.forEach(function (n, i) { put('·  ' + n, M, ly + 17 + i * 12); });
    footer(4);

    /* ============ 5. the schedule (Main Marks' payment sheet, grouped by year) ============ */
    doc.addPage();
    head(L8.schedT, L8.schedSub(T.long(when)));
    var qn = 0;
    var items = s.rows.map(function (r) {
      return { what: r.kind === 'down' ? L8.rowDown : r.kind === 'bulk' ? L8.rowBulk : L8.rowInst(++qn, s.quarters), date: r.date, months: r.month, amount: r.amount };
    });
    var TW = W - 2 * M - 12, ty0 = 110, hhd = 22, rh2 = 15.4, PAD = 7, FIT = 34, GAP = 14, lastYr = 0;
    /* 13 Dec 2026, his word: the dates the client COLLECTS rent stand out in the schedule (a lime row after that day's
       payment, the amount with a plus). Never added to the payments: the table's re-added total skips them */
    if (s.rent) s.rent.dates.forEach(function (d, k) {
      var at = 0; items.forEach(function (it, i) { if (it.months <= 12 * (k + 1)) at = i + 1; });
      items.splice(at, 0, { what: L8.rowRent(s.rent.pct), date: d, months: 12 * (k + 1), amount: s.rent.each, rent: true });
    });
    if (s.maint) items.push({ what: L8.rowMaint(s.maint.pct), date: s.maint.date, months: 99999, amount: s.maint.amount, maint: true });
    items.forEach(function (it) { it.year = it.maint ? 0 : Math.max(1, Math.ceil(it.months / 12)); it.start = it.year !== lastYr; lastYr = it.year; });
    var split = items.length > FIT, cut = items.length;
    if (split) {
      var best = Infinity;
      items.forEach(function (it, i) { if (!it.start || i === 0 || i > FIT || items.length - i > FIT) return; if (Math.abs(i - items.length / 2) < best) { best = Math.abs(i - items.length / 2); cut = i; } });
      if (best === Infinity) cut = Math.ceil(items.length / 2);
    }
    var tables = split ? [items.slice(0, cut), items.slice(cut)] : [items];
    var per = Math.max.apply(null, tables.map(function (t) { return t.length; }));
    var tw = split ? (TW - GAP) / 2 : TW, bodyTop = ty0 + hhd, totalTop = bodyTop + per * rh2;
    var HEAD = L8.cols, keys = ['year', 'due', 'what', 'amt'];
    function textOf(it, k) { return k === 'year' ? (it.start && !it.maint ? L8.year(it.year) : '') : k === 'due' ? T.day(it.date) : k === 'what' ? it.what : (it.rent ? '+ ' : '') + money(it.amount); }
    var bs = split ? 8 : 8.5, cols;
    for (;;) {
      cols = keys.map(function (k) {
        font('semi', 7.8); var wmax = width(HEAD[k]);
        font('semi', bs); items.forEach(function (it) { wmax = Math.max(wmax, width(textOf(it, k))); });
        return { k: k, need: wmax + 2 * PAD, w: wmax + 2 * PAD, align: k === 'amt' ? 'right' : null };
      });
      var fixed = cols.reduce(function (sum, cl) { return cl.k === 'what' ? sum : sum + cl.w; }, 0), whatc = cols[2];
      if (tw - fixed >= whatc.need || bs <= 7) { var spare = Math.max(0, tw - fixed - whatc.need); whatc.w = whatc.need + spare * (split ? 1 : 0.55); if (!split) cols[3].w += spare * 0.45; break; }
      bs -= 0.25;
    }
    function cell(str, x0, ci, top, hgt, sz) {
      var left = x0; for (var j = 0; j < ci; j++) left += cols[j].w;
      var cl = cols[ci], base = top + hgt / 2 + sz * 0.36;
      if (cl.align === 'right') put(str, left + cl.w - PAD, base, { align: 'right' }); else put(str, left + PAD, base);
    }
    var running = 0;
    tables.forEach(function (list, t) {
      var x0 = M + t * (tw + GAP);
      fill('#FFFFFF'); R(x0, ty0, tw, totalTop - ty0, 'F');
      fill(C.primary); R(x0, ty0, tw, hhd, 'F');
      font('semi', 7.8); ink('#FFFFFF');
      cols.forEach(function (cl, ci) { cell(HEAD[cl.k], x0, ci, ty0, hhd, 7.8); });
      list.forEach(function (it, i) {
        var top = bodyTop + i * rh2;
        if (it.start) { fill(it.maint ? C.accentTint : C.years[(it.year - 1) % 2]); R(x0, top, tw, rh2, 'F'); }
        if (it.rent) { fill(C.rentFill); R(x0, top, tw, rh2, 'F'); fill(LIME); R(x0, top, 3, rh2, 'F'); }
        cols.forEach(function (cl, ci) {
          if (cl.k === 'year') { if (!it.start) return; font('semi', bs); ink(C.primary); }
          else if (it.rent) { font('semi', bs); ink(cl.k === 'amt' ? LIME_INK : C.primary); }
          else if (cl.k === 'amt') { font(it.start ? 'semi' : 'medium', bs); ink(C.primary); }
          else { font(it.start ? 'semi' : 'normal', bs); ink(C.text); }
          cell(textOf(it, cl.k), x0, ci, top, rh2, bs);
        });
        if (!it.rent) running += it.amount;
      });
      stroke(C.tableRule, 0.45);
      var vx = x0; for (var ci = 0; ci < cols.length - 1; ci++) { vx += cols[ci].w; Ln(vx, bodyTop, vx, totalTop); }
      for (var r = 1; r < per; r++) { if (list[r] && list[r].start) continue; Ln(x0, bodyTop + r * rh2, x0 + tw, bodyTop + r * rh2); }
      stroke(C.yearRule, 1.1);
      list.forEach(function (it, i) { if (it.start && i > 0) Ln(x0, bodyTop + i * rh2, x0 + tw, bodyTop + i * rh2); });
      stroke(C.tableBorder, 0.8); R(x0, ty0, tw, totalTop - ty0, 'S');
    });
    /* the table RE-ADDED, not the total restated: a copied total would print even if the rows did not add up */
    if (running !== s.payable) throw new Error('The schedule adds to ' + running + ', not ' + s.payable + '. No document.');
    fill(C.totalFill); R(M, totalTop, TW, hhd, 'F');
    font('semi', 9.5); ink(C.primary);
    put(s.maint ? L8.payable : L8.planTotal, M + PAD + 1, totalTop + hhd / 2 + 3.4);
    put(T.egp(running), M + TW - PAD - 1, totalTop + hhd / 2 + 3.4, { align: 'right' });
    stroke(C.tableBorder, 0.8); R(M, totalTop, TW, hhd, 'S');
    stroke(C.primary, 1.1); Ln(M, totalTop, M + TW, totalTop);
    if (s.rent) { font('normal', 8.5); ink(C.grey); put(L8.rentLine(T.egp(s.rent.each), s.rent.years), M, totalTop + hhd + 18); }
    footer(5);
    undo();
    return doc;
  }

  ELI.offer = { details: details, caption: caption, makePdf: makePdf, picture: picture, offerText: offerText };
}(typeof window !== 'undefined' ? window : globalThis));
