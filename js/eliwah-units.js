/* ------------------------------------------------------------------
   EVERY ELIWAH UNIT, ONE LIST (build 13, 9 Dec 2026), for the store: the offer pages (what an offer is saved as)
   and My activity (Main Marks' page, through js/mm/eliwah-inventory.js) read the same list, so they never disagree.

     ELI.unitsAll(cfg)        -> [{ code, raw, project, projectName, line, product, type, floor, area, outdoor,
                                    listPrice, status, sellable }]
     ELI.storeCode(pid, code) -> the code the store keeps for a unit

   THE STORE'S CODE. The database allows one open reservation and one contract per unit code (Main Marks' rule).
   Eliwah's four projects reuse 11 codes (Circle's C209 is also a Key Mall unit; 99 Mall and Key Mall both have a
   GR-8), so a code used by more than one project is kept with its project in front ("CM C209", "KM C209"); every
   other code is kept as it is ("MC901"). Worked out from the units themselves, never typed in.
   Prices: the list's "Total unit price" (js/prices.js, the saved copy). Status: the list as saved with the build.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  var ELI = root.ELI || (root.ELI = {});
  var TAG = { circle: 'CM', n99: '99', key: 'KM', east: 'EH' };
  /* Main Marks' product words, Eliwah's lines */
  var PRODUCT = { commercial: 'Shops', clinics: 'Clinics', medical: 'Clinics', admin: 'Offices', apartments: 'Service apartments' };
  var TYPE = { commercial: 'Commercial', clinics: 'Clinic', medical: 'Clinic', admin: 'Admin', apartments: 'Apartment' };
  var cache = null, seen = null;

  function counts() {
    if (seen) return seen;
    seen = {};
    var U = root.UNITS || {};
    Object.keys(U).forEach(function (pid) {
      Object.keys(U[pid].plans || {}).forEach(function (k) {
        (U[pid].plans[k].units || []).forEach(function (u) {
          var c = String(u.code || '').toUpperCase();
          (seen[c] = seen[c] || {})[pid] = true;
        });
      });
    });
    return seen;
  }
  function storeCode(pid, code) {
    var c = String(code || '').trim().toUpperCase(), s = counts()[c];
    return s && Object.keys(s).length > 1 ? (TAG[pid] || pid.toUpperCase()) + ' ' + c : c;
  }
  function lineOf(p, pl) {
    return (p.lines || []).filter(function (l) {
      return String(pl.part).split(',').every(function (x) { return (l.parts || []).indexOf(x) >= 0; }) && (!pl.lines || pl.lines.indexOf(l.id) >= 0);
    })[0] || null;
  }
  function unitsAll(cfg) {
    if (cache) return cache;
    var U = root.UNITS || {}, P = root.PRICES || {}, out = [];
    ((cfg || root.CONFIG || {}).projects || []).forEach(function (p) {
      var book = U[p.id];
      if (!book || !book.plans) return;
      Object.keys(book.plans).forEach(function (k) {
        var pl = book.plans[k], l = lineOf(p, pl);
        (pl.units || []).forEach(function (u) {
          var raw = String(u.code || '').toUpperCase(), price = (P[p.id] || {})[raw] || null;
          out.push({
            code: storeCode(p.id, raw), raw: raw, project: p.id, projectName: p.name,
            line: l ? l.id : '', product: l ? (PRODUCT[l.id] || l.name) : '', type: l ? (TYPE[l.id] || 'Unit') : 'Unit',
            floor: pl.name, building: p.name, area: u.m2 || null, outdoor: u.outM2 || 0,
            listPrice: price, finalPrice: price, status: u.status || '',
            sellable: u.status === 'Available' && !p.soon && price > 0
          });
        });
      });
    });
    cache = out;
    return out;
  }
  ELI.storeCode = storeCode;
  ELI.unitsAll = unitsAll;
  ELI.PRODUCT = PRODUCT;
}(typeof window !== 'undefined' ? window : globalThis));
