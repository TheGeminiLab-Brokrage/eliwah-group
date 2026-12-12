/* ------------------------------------------------------------------
   ELIWAH BUILD 19: THE CLIENT'S LIVE UNIT LISTS, read in one place. Moved WORD FOR WORD out of js/project.js (where it
   was written for builds 9-16: book.live, a floor's own pl.liveList, CSV or JSON, 8 s per link, fail closed), so that
   the inventory download (js/mm/invexport.js, his word 12 Dec 2026: "the inventory download for the admin and
   managers") reads exactly what the project pages read. One reader: a fix here is a fix for both.
     ELI_LIVE.readLive(book) -> Promise<boolean>: every list of that project's book read; each unit's status, area,
       outdoor area and price (u.livePrice) taken from the row with its code; pl.fresh / book.fresh say what was read.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  function csvRows(text) {
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
      if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function fetchList(urls, i) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, urls.length > 1 ? 8000 : 12000);
    return fetch(urls[i], ctl ? { signal: ctl.signal } : {}).then(function (r) {
      if (!r.ok) throw new Error('status ' + r.status);
      return r.text();
    }).then(function (text) {
      clearTimeout(t);
      return /^\s*\{/.test(text) ? JSON.parse(text) : { sheets: { list: csvRows(text) } };
    }).catch(function (e) {
      clearTimeout(t);
      if (i + 1 < urls.length) return fetchList(urls, i + 1);
      throw e;
    });
  }
  /* a list's rows: unit code -> { status, area, outdoor }, columns found by HEADER on every tab */
  function rowsMap(j) {
    var map = {};
    Object.keys(j.sheets || {}).forEach(function (k) {
      var rows = j.sheets[k] || [], h = -1;
      rows.forEach(function (r, i) { if (h < 0 && r.some(function (v) { return /^unit code$/i.test(String(v).trim()); })) h = i; });
      if (h < 0) return;
      var col = function (n) { return rows[h].findIndex(function (v) { return String(v).trim().toLowerCase() === n; }); };
      var cC = col('unit code'), cS = col('status'), cA = col('indoor area'), cO = col('outdoor area'), cP = col('total unit price');
      rows.slice(h + 1).forEach(function (r) {
        var c = String(r[cC] || '').trim().toUpperCase();
        if (c) map[c] = { status: String(r[cS] || '').trim(), area: +String(r[cA] || '').replace(/,/g, '') || null, out: cO >= 0 ? (+r[cO] || 0) : null, price: cP >= 0 ? money(r[cP]) : null };
      });
    });
    return map;
  }
  /* a price on the list: "6,650,000" or 6650000.0 -> 6650000; anything else (blank, words) -> null, and no price is shown */
  function money(v) { var s = String(v == null ? '' : v).replace(/[,\s٬]/g, ''); return /^\d+(\.\d+)?(e\+?\d+)?$/i.test(s) && +s > 0 ? Math.round(+s) : null; }   /* "2.405E7" (99 Mall GR-22) = 24,050,000 */
  function applyMap(plans, map) {
    plans.forEach(function (pl) {
      pl.units.forEach(function (u) {
        var row = map[String(u.code).toUpperCase()];
        u.status = !row ? 'No longer listed' : /^available$/i.test(row.status) ? 'Available' : (row.status || 'No status');
        if (row && row.area) u.m2 = row.area;
        if (row && row.out !== null) u.outM2 = row.out;
        if (row) u.livePrice = row.price;
      });
    });
  }
  /* 9 Dec 2026 (his word: "those are the links you must be linked to"): a floor may read ITS OWN list (pl.liveList:
     99 Mall and Key Mall, through the same Apps Script, ?file=99 / ?file=key). The answer is believed only if it is
     that file (its name holds pl.liveList.expect): until the script is re-deployed it still answers with Circle's file,
     and then the floor keeps the list saved with the build. */
  function readLive(book) {
    var ids = Object.keys(book.plans), jobs = [];
    if (book.live) {
      var mine = ids.filter(function (id) { return !book.plans[id].fixed && !book.plans[id].liveList; }).map(function (id) { return book.plans[id]; });
      jobs.push(fetchList([].concat(book.live), 0).then(function (j) {
        var map = rowsMap(j);
        if (!Object.keys(map).length) throw new Error('empty list');
        applyMap(mine, map);
        mine.forEach(function (pl) { pl.fresh = true; });
        return true;
      }).catch(function () { mine.forEach(function (pl) { pl.fresh = false; }); return false; }));
    }
    var byUrl = {};
    ids.forEach(function (id) { var pl = book.plans[id]; if (pl.liveList) (byUrl[pl.liveList.url] = byUrl[pl.liveList.url] || []).push(pl); });
    Object.keys(byUrl).forEach(function (url) {
      var pls = byUrl[url], expect = pls[0].liveList.expect;
      jobs.push(fetchList([url], 0).then(function (j) {
        if (String(j.file || '').toUpperCase().indexOf(expect) < 0) throw new Error('not ' + expect);   /* not that file: keep the saved list */
        var map = rowsMap(j);
        if (!Object.keys(map).length) throw new Error('empty');
        applyMap(pls, map);
        pls.forEach(function (pl) { pl.fresh = true; pl.asOf = j.updated || pl.asOf; });
        return true;
      }).catch(function () { pls.forEach(function (pl) { pl.fresh = false; }); return false; }));
    });
    return Promise.all(jobs).then(function (r) { book.fresh = r.length ? r.every(Boolean) : false; return book.fresh; });
  }
  root.ELI_LIVE = { readLive: readLive, csvRows: csvRows, rowsMap: rowsMap, money: money };
}(window));
