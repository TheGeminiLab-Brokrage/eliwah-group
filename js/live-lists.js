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
  /* 12 Dec 2026, his word: "make sure this would never happen. You should be able to read the inventory live with no
     problem". THE STORE READS EVERY LIST EVERY 2 MINUTES (db/apply-10.js: on the server, no CORS, Google's redirects
     followed, only a copy that IS that list is kept). The page asks the store once for every copy (eli_live_lists(),
     staff only). A copy younger than FRESH is the live list: no call to Google at all. Older: Google directly, as
     before; if Google fails too, the store's copy if it is less than a day old; only then the saved list and the
     warning. */
  var FRESH = 600, STALE_OK = 86400, storeP = null;
  function parseBody(text) { return /^\s*\{/.test(text) ? JSON.parse(text) : { sheets: { list: csvRows(text) } }; }
  function storeCopies() {
    if (storeP) return storeP;
    var A = window.MM && MM.auth;
    if (!A || !A.rpc || !(A.real && A.real())) return (storeP = Promise.resolve({}));
    storeP = new Promise(function (ok) {
      var t = setTimeout(function () { ok({}); }, 5000);   /* the store slow: carry on with Google */
      A.rpc('eli_live_lists', {}).then(function (r) { clearTimeout(t); ok(r && r.status === 200 && r.body && typeof r.body === 'object' ? r.body : {}); },
        function () { clearTimeout(t); ok({}); });
    });
    return storeP;
  }
  function fetchList(urls, i) {
    return storeCopies().then(function (map) {
      var copy = function (maxAge) { for (var k = 0; k < urls.length; k++) { var c = map[urls[k]]; if (c && c.body && c.age_s <= maxAge) return parseBody(c.body); } return null; };
      var fresh = copy(FRESH);
      if (fresh) return fresh;
      return netList(urls, i || 0).catch(function (e) { var old = copy(STALE_OK); if (old) return old; throw e; });
    });
  }
  function netList(urls, i) {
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
      if (i + 1 < urls.length) return netList(urls, i + 1);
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
        if (c) map[c] = { status: String(r[cS] || '').trim(), area: area(r[cA]), out: cO >= 0 ? (+r[cO] || 0) : null, price: cP >= 0 ? money(r[cP]) : null };
      });
    });
    return map;
  }
  /* 13 Dec 2026, East Hub GR-34 (a duplex): its area is written "Ground 34 + First 34": the floors' areas added (68).
     A plain number as before; anything else null (the area saved with the build stays). Same rule: scripts/plans-book.js */
  function area(v) {
    var s = String(v == null ? '' : v).replace(/,/g, '').trim();
    if (/^\d+(\.\d+)?$/.test(s)) return +s || null;
    var n = /\+/.test(s) ? s.match(/\d+(\.\d+)?/g) : null;
    return n && n.length > 1 ? n.reduce(function (t, x) { return t + +x; }, 0) : null;
  }
  /* a price on the list: "6,650,000" or 6650000.0 -> 6650000; anything else (blank, words) -> null, and no price is shown */
  function money(v) { var s = String(v == null ? '' : v).replace(/[,\s٬]/g, ''); return /^\d+(\.\d+)?(e\+?\d+)?$/i.test(s) && +s > 0 ? Math.round(+s) : null; }   /* "2.405E7" (99 Mall GR-22) = 24,050,000 */
  /* 21 Dec 2026, his word: a typo that still plainly means Available is Available ("availble", "avaliable"); a status that
     says hold / held / reserved / booked in any way is held (shown in its own colour, never offered); sold, contracted,
     unavailable or a removed row stays hidden. Anything else is not sellable (fail closed). Held and sold words win over
     the available test, so "Available - on hold" is held and "Unavailable" is never sellable. */
  function lev(a, b) {
    var p = [], i, j, c;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = p[0]; p[0] = i;
      for (j = 1; j <= b.length; j++) { c = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = c; }
    }
    return p[b.length];
  }
  function readStatus(raw) {
    var t = String(raw == null ? '' : raw).toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return 'No status';
    if (/sold|contract|cancel|unavail|not avail|handed|deliver/.test(t)) return String(raw).trim();
    if (/reserv|book/.test(t)) return 'Reserved';
    if (/hold|held/.test(t)) return 'On hold';
    var w = t.split(' ')[0];
    if (w.length >= 5 && (w.indexOf('avail') === 0 || lev(w, 'available') <= 2)) return 'Available';
    return String(raw).trim();
  }
  function applyMap(plans, map) {
    plans.forEach(function (pl) {
      pl.units.forEach(function (u) {
        var row = map[String(u.code).toUpperCase()];
        u.status = !row ? 'No longer listed' : readStatus(row.status);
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
  root.ELI_LIVE = { readLive: readLive, csvRows: csvRows, rowsMap: rowsMap, money: money, storeCopies: storeCopies };
}(window));
