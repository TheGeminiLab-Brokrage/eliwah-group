/* ------------------------------------------------------------------
   ELIWAH BUILD 19: what Main Marks' "Find a unit" (js/finder.js) needs from the page, answered from Eliwah's own:
     MM.el, MM.t            the page's element maker and plain English words
     MM.inventory.num       Main Marks' number reader (typed amounts: "1.5m", Arabic digits, "1,200,000")
     MM.plans.applicable    the plans of the unit's project (js/config.js paymentPlans[project.plans]: "the same three
                            plans for every line of a project", his word 9 Dec 2026)
     MM.plans.schedule      each plan worked by ELIWAH'S OWN ENGINE, js/payplan.js, the one the offer uses
   THE BUDGET RULE, Main Marks' (never assume money the client did not say), on Eliwah's plans:
     down     the down payment, the cash the client needs now
     quarter  the MOST the client pays in any one quarter after that: the instalment, or a bulk payment (the 15% plan
              pays 5% at months 6, 12 and 18 before its instalments start), whichever is larger. So a unit is never
              shown as affordable on a quarter the client could not pay. The maintenance is not part of the plan
              (his rule, js/payplan.js) and is not tested, as the offer keeps it out of the plan.
   ELI_FINDER.units(...) turns a line's floors into the finder's unit rows.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};
  var N = root.APP;
  if (!MM.el) MM.el = function (tag, cls, text) { return N.el(tag, cls, text); };
  if (!MM.t) MM.t = function (s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
  MM.inventory = MM.inventory || {};
  if (!MM.inventory.num) MM.inventory.num = function (raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw)
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x0660; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x06F0; })
      .replace(/٬/g, '').replace(/٫/g, '.')
      .replace(/[^0-9.\-]/g, '');
    if (!s || s === '-' || s === '.') return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  };

  MM.plans = MM.plans || {};
  MM.plans.applicable = function (family) {
    var list = ((root.CONFIG || {}).paymentPlans || {})[family] || [];
    return list.map(function (pl) { return { id: pl.id, label: pl.name, raw: pl, discount: 0 }; });
  };
  MM.plans.schedule = function (o) {
    if (!(o && o.listPrice > 0) || !root.PAYPLAN) return null;
    var s = root.PAYPLAN.schedule(o.plan.raw, o.listPrice, new Date(), null);
    var byQ = {}, regular = s.each, last = 0;
    s.rows.forEach(function (r) {
      if (r.kind === 'down') return;
      var q = Math.ceil(r.month / 3);
      byQ[q] = (byQ[q] || 0) + r.amount;
      if (r.kind === 'quarter') last = r.amount;
    });
    var most = Object.keys(byQ).reduce(function (a, k) { return Math.max(a, byQ[k]); }, 0);
    /* `each` is the most in any quarter (what the finder shows and tests), `lastInstalment` the last quarter */
    return { cash: false, downTotal: s.down, payable: s.total, each: Math.max(most, regular), lastInstalment: last, broken: !(s.total > 0) };
  };

  function floorId(name) {
    var s = String(name || '').toLowerCase(), m = /([0-9]+)/.exec(s);
    return /lower ground/.test(s) ? 'lower' : /ground/.test(s) ? 'ground' : m ? 'f' + m[1] : s;
  }
  /* SHARED UNITS (13 Dec 2026): Key Mall's own list marks them ("shared or free": C307A, C307B, A804B ...), and every unit it
     marks shared, and only those, has a letter after its number. Circle's lists have no such column; its split units carry
     the same letter (C230A, A532A). So: a code ending in a number and a letter is a shared unit. */
  function isShared(code) { return /[0-9][A-Za-z]$/.test(String(code || '').trim()); }
  /* a line's floors -> the finder's rows. The page's own rules decide: sellable(u) and its price (priceOf). */
  function units(book, ids, sellable, priceOf, typeWord) {
    var out = [];
    ids.forEach(function (id) {
      var pl = book.plans[id];
      (pl.units || []).forEach(function (u) {
        var v = (priceOf(pl, u) || {}).v || null;
        out.push({ code: u.code, building: id, fid: floorId(pl.name), area: u.m2 || null, listPrice: v,
                   status: u.status, sellable: !!(sellable(u) && v > 0), type: typeWord, u: u, shared: isShared(u.code) });
      });
    });
    return out;
  }
  root.ELI_FINDER = { units: units, floorId: floorId, isShared: isShared };
}(window));
