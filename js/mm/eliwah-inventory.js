/* ------------------------------------------------------------------
   MAIN MARKS' INVENTORY READER, ANSWERED FROM ELIWAH'S UNITS (build 13, 9 Dec 2026).
   Main Marks' js/inventory.js reads Moray's one sheet. On my.html (Main Marks' page) this file stands in its place
   with the same calls and the same answer, built from every Eliwah unit (js/eliwah-units.js):
     load(spec) -> Promise<{ units: [sellable], all: [every unit], problems: [], demo: false }>
     num, floorId, readStatus, parseCSV, version: as Main Marks'.
   The unit list is the one saved with the build (statuses and prices as of that day); it decides whether a unit
   typed in a reservation or a contract is one Eliwah has, and fills in its floor, size and price.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  var MM = root.MM || (root.MM = {});
  /* Main Marks' own number reader (inventory.js num): Arabic digits and separators, "EGP 1,200,000", "1.2" */
  function num(raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw)
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x0660; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x06F0; })
      .replace(/٬/g, '').replace(/٫/g, '.')
      .replace(/[^\d.\-]/g, '');
    if (!s || s === '-' || s === '.') return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }
  function floorId(raw) {
    var s = String(raw || '').trim().toLowerCase();
    if (/lower ground/.test(s)) return 'lower';
    if (/ground/.test(s)) return 'ground';
    var m = /(\d+)/.exec(s);
    return m ? 'f' + m[1] : s;
  }
  function load() {
    var src = root.ELI_CONFIG || root.CONFIG;
    return Promise.resolve().then(function () {
      var all = root.ELI.unitsAll(src).map(function (u) {
        return { code: u.code, project: u.projectName, building: u.building, floor: u.floor, type: u.type, kind: u.product,
          product: u.product, area: u.area, listPrice: u.listPrice, finalPrice: u.finalPrice, status: u.status, sellable: u.sellable };
      });
      return { units: all.filter(function (u) { return u.sellable; }), all: all, problems: [], demo: false };
    });
  }
  MM.inventory = {
    version: function () { return Promise.resolve(null); }, load: load, num: num, floorId: floorId,
    parseCSV: function () { return []; }, readStatus: function (s) { return { ok: /^available$/i.test(String(s || '').trim()), label: s }; },
    byBuilding: function () { return {}; }, floorsOf: function () { return []; }, COLS: {}
  };
}(typeof window !== 'undefined' ? window : globalThis));
