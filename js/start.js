/* ------------------------------------------------------------------
   ELIWAH BUILD 19: where a sales manager lands after signing in (start.html), Main Marks' js/start.js in Eliwah's
   shell (js/core.js header, account menu and footer). Two cards: his team's Team Pulse (manager.html) and the sales
   app (the projects page). He is a seller as well as a manager, so the sign-in does not choose for him. Everyone else has
   one place to go and never sees this page (MM.auth.leads(): a sales manager, a director, the CCO).
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  var N = window.APP;
  if (!N.guard()) return;
  var A = window.MM && MM.auth;
  if (!(A && A.leads && A.leads())) { location.replace('projects.html'); return; }
  var me = N.auth.current() || {};
  document.getElementById('hdr').appendChild(N.header([]));
  document.getElementById('ftr').appendChild(N.footer());
  var first = String(me.name || '').trim().split(/\s+/)[0] || '';
  document.getElementById('hello').textContent = first ? 'Welcome, ' + first : 'Welcome';
}());
