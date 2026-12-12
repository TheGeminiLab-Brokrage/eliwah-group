/* ------------------------------------------------------------------
   PAYMENT PLAN CALCULATOR (build 11, 9 Dec 2026). One plan + one unit price -> the schedule.
   The rules, in Muhanad's words of 9 Dec 2026 (from Eliwah's PDF and voice notes):
   - Every instalment is QUARTERLY and equal.
   - The down payment and the bulk payments are shares of the unit's price.
   - A discount (the 15% plan's 20%) comes off what REMAINS: price less the down payment less the bulks.
     The rest after the discount is spread equally across the quarters.
   - The 10% plan: 10% today, the remaining 90% quarterly over 6 (New Cairo) or 7 (New Capital) years,
     the first quarter 3 months after today. Rent income: 4% (5%) of the TOTAL price, received at the end of each
     of the first 3 years. Nothing is written about rent after delivery (his word).
   - The 15% plan: the instalments start after 3 years.
   - MAINTENANCE (his word, 9 Dec 2026: "you already know the EMC maintenance ... also 99", from the old offer app, his rule of
     5 Nov 2026): 10% of the LIST price (before any discount), ONE payment one year before delivery: month 24 for
     East Hub · EMC (delivery 3 years), month 30 for 99 Mall · 9MC (delivery 3.5 years). It is not part of the plan:
     it stays out of the rows, the plan total and the incentive, and is added on top in "Total payable". Project config
     maintenance: { pct, month }; Key Mall and Circle Mall the same as East Hub (his word, 12 Dec 2026: 10%, delivery 3 years,
     paid 1 year before = month 24). A project without it shows none.
   Amounts are whole pounds; the last instalment takes the rounding, so the parts always add up.
   With no price (price null) the same schedule comes out in percent of the price.
   ------------------------------------------------------------------ */
(function () {
  function addMonths(d, m) {
    var x = new Date(d.getFullYear(), d.getMonth() + m, 1);
    var last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    x.setDate(Math.min(d.getDate(), last));
    return x;
  }

  /* plan: { down, bulks:[{month,pct}], rest:{years, firstMonth, off}, rent:{pct, years} } (all pct as 10 = 10%) */
  function schedule(plan, price, start, maintenance) {
    var pctMode = !(price > 0);
    var P = pctMode ? 100 : price;
    var r = pctMode ? function (n) { return Math.round(n * 1000) / 1000; } : Math.round;
    start = start || new Date();
    var rows = [];
    var down = r(P * plan.down / 100);
    rows.push({ month: 0, date: start, kind: 'down', what: 'Down payment', amount: down });
    var paidBefore = down;
    (plan.bulks || []).forEach(function (b) {
      var a = r(P * b.pct / 100);
      paidBefore += a;
      rows.push({ month: b.month, date: addMonths(start, b.month), kind: 'bulk', what: 'Bulk payment', amount: a });
    });
    var remaining = P - paidBefore;                      /* what is left after the down payment and the bulks */
    var off = plan.rest.off ? r(remaining * plan.rest.off / 100) : 0;
    var net = remaining - off;
    var n = plan.rest.years * 4;
    var each = r(net / n);
    for (var i = 0; i < n; i++) {
      var m = plan.rest.firstMonth + 3 * i;
      var amt = i === n - 1 ? r(net - each * (n - 1)) : each;
      rows.push({ month: m, date: addMonths(start, m), kind: 'quarter', what: 'Quarter ' + (i + 1) + ' of ' + n, amount: amt });
    }
    rows.sort(function (a, b) { return a.month - b.month; });
    var rent = plan.rent ? { each: r(P * plan.rent.pct / 100), years: plan.rent.years, pct: plan.rent.pct,
      dates: Array.apply(null, Array(plan.rent.years)).map(function (_, k) { return addMonths(start, 12 * (k + 1)); }) } : null;
    var maint = maintenance && maintenance.pct > 0 ? { pct: maintenance.pct, month: maintenance.month, date: addMonths(start, maintenance.month), amount: r(P * maintenance.pct / 100) } : null;
    var total = r(paidBefore + net);
    return {
      maint: maint, payable: maint ? r(total + maint.amount) : total,
      pctMode: pctMode, price: P, rows: rows, down: down, bulks: paidBefore - down, remaining: remaining,
      off: off, net: net, quarters: n, each: each, total: r(paidBefore + net), rent: rent,
      firstQuarter: addMonths(start, plan.rest.firstMonth), lastQuarter: addMonths(start, plan.rest.firstMonth + 3 * (n - 1))
    };
  }

  var api = { schedule: schedule, addMonths: addMonths };
  if (typeof module !== 'undefined') module.exports = api; else window.PAYPLAN = api;
})();
