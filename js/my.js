/* ------------------------------------------------------------------
   My activity and Profile (build 12, 9 Dec 2026).

   His word: "my activity, have this tab work, but we will add it soon ... as we will link the database later".
   Main Marks' my.html: the sales agent's own week (offers, special requests, active companies, orientations,
   meetings, reservations, contracts) and the Profile behind the same bar. Here the tab opens and says what it
   will show and that it goes live once the app is linked to the database. No figure is shown: nothing is
   recorded yet, and a made-up number would be read as real. Profile shows who is signed in, and Sign out.
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  var N = window.APP, el = N.el;
  if (!N.guard()) return;
  var app = document.getElementById('app');
  app.appendChild(N.header([{ label: 'My activity' }]));
  var main = el('main', 'pj picker my');
  app.appendChild(main);
  app.appendChild(N.salesBar());

  function paint() {
    var prof = location.hash === '#profile', me = N.auth.current() || {};
    document.title = CONFIG.brand.name + ' — ' + (prof ? 'Profile' : 'My activity');
    [].forEach.call(document.querySelectorAll('.sbar .sb-btn'), function (a) {
      var mine = prof ? /#profile$/.test(a.getAttribute('href')) : a.getAttribute('href') === 'my.html';
      if (mine) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    main.textContent = '';
    var intro = el('section', 'pj-intro pick-intro');
    if (prof) {
      intro.appendChild(el('p', 'eyebrow', 'Profile'));
      intro.appendChild(el('h1', 'pick-title', me.name || 'Your profile'));
      intro.appendChild(el('p', 'pick-lede', ((CONFIG.roles && CONFIG.roles[me.role] && CONFIG.roles[me.role].label) || 'Sales agent') + ' · ' + CONFIG.brand.name + '.'));
      main.appendChild(intro);
      var card = el('div', 'q-unitcard my-prof');
      [['Name', me.name || ''], ['Work email', me.email || ''], ['Role', (CONFIG.roles && CONFIG.roles[me.role] && CONFIG.roles[me.role].label) || ''], ['Company', CONFIG.brand.name]].forEach(function (x) {
        if (!x[1]) return;
        var c = el('div'); c.appendChild(el('span', 'q-lab', x[0])); c.appendChild(el('span', 'q-v', x[1])); card.appendChild(c);
      });
      main.appendChild(card);
      var out = el('button', 'q-ghost my-out', 'Sign out'); out.type = 'button';
      out.addEventListener('click', function () { N.auth.signOut(); location.assign('login.html'); });
      main.appendChild(out);
    } else {
      intro.appendChild(el('p', 'eyebrow', 'My activity'));
      intro.appendChild(el('h1', 'pick-title', 'Your work, at a glance'));
      intro.appendChild(el('p', 'pick-lede', 'What you send and record, and how your brokerage companies answer.'));
      main.appendChild(intro);
      var box = el('section', 'my-soon');
      box.appendChild(el('span', 'q-pill', 'Coming soon'));
      box.appendChild(el('h2', null, 'This page fills once the app is linked to the database'));
      box.appendChild(el('p', null, 'Until then every offer you send works as usual. When it is linked, this page will show:'));
      var ul = el('ul', 'my-list');
      [['Offers you sent', 'special requests and broadcasts'], ['Active brokerage companies', 'asked in the last 14 days'],
        ['Companies gone quiet', '14 to 28 days'], ['Orientations and workshops', 'and what they led to'],
        ['Meetings', 'by company'], ['Reservations and contracts', 'by unit']].forEach(function (x) {
        var li = el('li'); li.appendChild(document.createTextNode(x[0])); li.appendChild(el('span', null, x[1])); ul.appendChild(li);
      });
      box.appendChild(ul);
      main.appendChild(box);
    }
    main.appendChild(N.footer());
  }
  paint();
  window.addEventListener('hashchange', paint);
  N.arrive([]);
}());
