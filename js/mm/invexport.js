/* ------------------------------------------------------------------
   ELIWAH BUILD 19: THE INVENTORY, AS THE APP READS IT, for the admin and the managers.
   His word, 12 Dec 2026: build "the inventory download for the admin and managers". Main Marks' js/invexport.js
   (builds 155, 197, 198, 211) with the same calls and the same 14-column rows, so the admin page's button and its
   Inventory report (js/mm/admin.js, js/mm/admin-analysis.js, ported from Main Marks) work unchanged.

   The rule of Main Marks build 198 (Muhanad, 25 Nov 2026: "only the available unit and the units on hold nothing
   else"): a unit is in the file only if the app offers it (status Available, with a price: js/eliwah-units.js
   `sellable`) or its status is On hold. Fail closed: any other word (Not listed, "availble", no status) is left out.

   Read at the moment it is pressed, from the client's LIVE lists, by the very reader the project pages use
   (js/live-lists.js). A project whose list cannot be read keeps the list saved with the build, and the file says so
   in its notes: the file never passes off saved statuses as live ones. The projects: every project a sales agent can
   open (not "coming soon"). Delivery = his rule: maintenance is paid one year before delivery (js/config.js).
   One sheet per project. Nothing is written anywhere.
   Needs, loaded before it: js/config.js, js/units.js, js/prices.js, js/eliwah-units.js, js/live-lists.js, mm/xlsx.js.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};
  var E = function () { return root.ELI_CONFIG || root.CONFIG || {}; };
  var t = function (s, v) { return MM.t ? MM.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };

  function projects() {
    return (E().projects || []).filter(function (p) { return p && !p.soon && root.UNITS && root.UNITS[p.id]; });
  }
  /* the app's own rule (js/eliwah-units.js lineOf): every part of the floor is the line's, and the floor's own lines */
  function lineOf(p, pl) {
    return (p.lines || []).filter(function (l) {
      return String(pl.part).split(',').every(function (x) { return (l.parts || []).indexOf(x) >= 0; }) && (!pl.lines || pl.lines.indexOf(l.id) >= 0);
    })[0] || null;
  }

  function floorRank(name) {
    var s = String(name || '').toLowerCase(), m = /([0-9]+)/.exec(s);
    return /lower ground/.test(s) ? -1 : /ground/.test(s) ? 0 : m ? +m[1] : 999;
  }
  function readProject(p) {
    var saved = root.UNITS[p.id];
    var book = JSON.parse(JSON.stringify(saved));   /* a copy: the page's own list is not changed by this read */
    var live = !!(book.live || Object.keys(book.plans || {}).some(function (k) { return book.plans[k].liveList; }));
    var read = live && root.ELI_LIVE ? root.ELI_LIVE.readLive(book) : Promise.resolve(false);
    return read.then(function (fresh) {
      var P = (root.PRICES || {})[p.id] || {}, TYPE = { commercial: 'Shop', clinics: 'Clinic', medical: 'Clinic', admin: 'Office', apartments: 'Apartment' };
      var dm = p.maintenance && p.maintenance.month ? p.maintenance.month + 12 : null;
      var rows = [], stale = [];
      Object.keys(book.plans || {}).forEach(function (k) {
        var pl = book.plans[k], l = lineOf(p, pl), order = floorRank(pl.name);
        if (live && !pl.fresh && !pl.fixed) stale.push(pl.name);
        (pl.units || []).forEach(function (u) {
          var code = String(u.code || '').toUpperCase();
          var price = u.livePrice > 0 ? u.livePrice : (P[code] > 0 ? P[code] : null);
          var sellable = u.status === 'Available' && price > 0;
          /* 17 Dec 2026: Reserved and On hold both go in the file, as the plan shows them (js/project.js heldKind) */
          var held = /^reserved$/i.test(String(u.status).trim()) ? 'Reserved' : /^(on[\s-]*)?hold$|^held$/i.test(String(u.status).trim()) ? 'On hold' : '';
          if (!(sellable || held)) return;
          rows.push([order, u.code, p.name, '', pl.name, l ? (TYPE[l.id] || 'Unit') : 'Unit', l ? l.name : '', u.m2 || null,
            pl.fresh ? t('The live list') : t('The list saved with the build'), price,
            t(sellable ? 'Available' : held), sellable ? t('Yes') : t('No'),
            u.poly && u.poly.length ? t('Yes') : t('No'), sellable ? t('Yes') : t('No'), dm ? dm / 12 : '']);
        });
      });
      /* floors from the bottom up (lower ground, ground, 1st, 2nd ...), then the codes in natural order */
      rows.sort(function (a, b) { return a[0] - b[0] || String(a[1]).localeCompare(String(b[1]), 'en', { numeric: true }); });
      rows = rows.map(function (r) { return r.slice(1); });
      var n = function (f) { return rows.filter(f).length; };
      var notes = [];
      if (!live) notes.push(t('This project has no live list: the statuses and prices saved with the build ({day}).', { day: book.asOf || '' }));
      else if (!fresh) notes.push(t('The live list could not be read now for: {floors}. Those floors show the list saved with the build.', { floors: stale.join(', ') || t('every floor') }));
      return {
        project: p, rows: rows, notes: notes,
        summary: [[t('Units in this file'), rows.length], [t('Available'), n(function (r) { return r[10] === t('Yes'); })],
                  [t('On hold'), n(function (r) { return r[10] !== t('Yes'); })], [t('With an outline on the drawing'), n(function (r) { return r[11] === t('Yes'); })],
                  [t('With the offer PDF'), n(function (r) { return r[12] === t('Yes'); })]]
      };
    });
  }

  function cols() {
    return [
      { h: t('Unit'), w: 10 }, { h: t('Project'), w: 16 }, { h: t('Block'), w: 7 }, { h: t('Floor'), w: 14 }, { h: t('Type'), w: 10 },
      { h: t('Line'), w: 16 }, { h: t('Area m²'), type: 'int', w: 9 }, { h: t('Area from'), w: 20 }, { h: t('Price'), type: 'money', w: 14 },
      { h: t('Status'), w: 11 }, { h: t('Offered'), w: 9 }, { h: t('Outline'), w: 9 }, { h: t('Offer PDF'), w: 10 }, { h: t('Delivery, years'), type: 'int', w: 10 }];
  }

  /* reads every project, builds one workbook and hands it to the browser. Resolves with the file name;
     rejects if a project could not be built (no half file). */
  function download() {
    var list = projects();
    if (!list.length || !MM.xlsx) return Promise.reject(new Error('nothing to read'));
    return Promise.all(list.map(readProject)).then(function (all) {
      var now = new Date(), one = all.length === 1;
      var name = one ? all[0].project.name : (E().brand && E().brand.name) || 'Eliwah Group';
      var report = {
        title: t('{name} inventory, as the app reads it', { name: name }),
        subtitle: t('Read {when}', { when: now.toLocaleString('en-GB') }),
        rtl: !!MM.isArabic,
        summary: [].concat.apply([], all.map(function (a) { return a.summary.map(function (s) { return [one ? s[0] : a.project.name + ' · ' + s[0], s[1]]; }); })),
        notes: [].concat.apply([], all.map(function (a) { return a.notes.map(function (x) { return one ? x : a.project.name + ': ' + x; }); })),
        tables: all.map(function (a) { return { title: one ? t('Units') : a.project.name, cols: cols(), rows: a.rows }; })
      };
      var file = name.replace(/[\\\/:*?"<>|·]/g, ' ').replace(/\s+/g, ' ').trim() + ' inventory - ' + now.toISOString().slice(0, 10) + '.xlsx';
      var blob = new Blob([MM.xlsx.workbook(report)], { type: MM.xlsx.type });
      var w = root.parent, hook = null;
      try { hook = w && w !== root && w.MMsave; } catch (e) { hook = null; }
      if (!(typeof hook === 'function' && hook(blob, file) === true)) {
        var a = document.createElement('a'), url = URL.createObjectURL(blob);
        a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      }
      return file;
    });
  }

  MM.invExport = { projects: projects, download: download, read: function () { return Promise.all(projects().map(readProject)); } };
}(window));
