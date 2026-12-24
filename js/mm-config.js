/* ------------------------------------------------------------------
   MY ACTIVITY'S SETTINGS (build 13, 9 Dec 2026). my.html is Main Marks' own page (its js/manager.js, the same
   script draws a manager's Team Pulse and a sales agent's My activity), so it reads settings in MAIN MARKS' shape.
   This file builds that shape from Eliwah's own (js/config.js, loaded just before it), and the offer pages keep
   theirs untouched.

   Main Marks' code looks for ONE project, by the id 'moray' (its inventory, its brokerages, its plans). Here that
   one project is the whole of Eliwah Group: every unit of every project (js/mm/eliwah-inventory.js), every payment
   plan of every area (the contract form's list), and no brokerage list yet (his word: no companies now; the store's
   list fills it once the admin adds them). The id stays 'moray' only because Main Marks' code asks for it; no
   screen shows it.
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  var E = window.CONFIG;
  window.ELI_CONFIG = E;
  var FAM = { cairo: ['nc', 'New Cairo'], capital: ['cap', 'New Capital'], capital99: ['c99', '99 Mall · 9MC'] };
  var plans = [];
  Object.keys(E.paymentPlans || {}).forEach(function (fam) {
    var f = FAM[fam] || [fam, fam];
    E.paymentPlans[fam].forEach(function (pl) {
      plans.push({
        id: f[0] + '-' + pl.id,                                  /* the store keeps this id on a contract */
        group: pl.id === 'std' ? 'original' : 'offer',
        label: f[1] + ' · ' + pl.name,
        down: pl.down / 100, years: pl.rest.years, every: 3
      });
    });
  });
  window.CONFIG = {
    build: E.build,
    brand: E.brand,
    demoMarks: false,
    usersDemo: false,
    users: [],
    /* his norms (memory "sales norms", the same as Main Marks): at least 3 broadcasts a day, 10 orientations a week */
    salesDay: { broadcasts: 3 },
    salesWeek: { orientations: 10 },
    /* THE FIRST MONTH (Muhanad, 24 Dec 2026): a team's Home for its first `days` days, counted from its first offer and never from before
       `live`, the day the page went live, so a team already working gets the whole month. Remove the line and the usual Home is back. */
    firstMonth: { live: '2026-12-25', days: 30 },
    store: E.store,
    roles: E.roles,
    salesTeam: null,
    projects: [{
      id: 'moray', name: E.brand.name,
      inventory: { eliwah: true },
      terms: {},   /* Main Marks' plan book reads terms.deliveryMonths; Eliwah's delivery is per project, in js/config.js */
      brokerages: [],
      plans: plans
    }]
  };
}());
