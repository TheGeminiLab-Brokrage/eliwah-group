/* Payment schedule maths.
 *
 * Terms supplied by Eliwah Group (config.js PAYMENT_PLANS, 2026-11-05):
 *   - two plans, 15/15 + 20% and 20/20 + 30%: a down payment and a payment
 *     after one year, then a discount on what REMAINS, paid in 16 quarterly
 *     instalments starting three months after DELIVERY (`afterDelivery`)
 *   - maintenance: 10% of the ORIGINAL (pre-discount) price, due one year
 *     before delivery; delivery is 3 years (EMC) or 3.5 years (9MC)
 *   - the engine still handles cash plans and plans whose instalments start
 *     from contract, though none is configured today
 *
 * !! NOT YET VERIFIED against a signed offer. The Ion generator's maths was
 * checked to the pound against a real customer offer before release; this one
 * has not been, because no sample offer has been provided yet. The assumptions
 * that a sample would settle are:
 *
 *   1. the first quarterly instalment falls 3 months after delivery (confirmed
 *      by Muhanad 2026-11-05 for both plans)
 *   2. maintenance is a single payment one year before delivery, not spread
 *   3. rounding: instalments are whole pounds, with the remainder absorbed by
 *      the FINAL instalment so the schedule sums to the price exactly
 *   4. there is no club / parking / delivery fee on top
 *
 * Change these here if the sample offer says otherwise — nothing downstream
 * hard-codes them.
 */

const round = (n) => Math.round(n);

/**
 * Fold one or more clinics into the single priced thing an offer is made of.
 *
 * Brokers regularly sell two adjacent clinics as one larger suite — "two 18 m²
 * units" — and the customer wants one price and one schedule, not two offers
 * stapled together. Rather than teach the schedule maths and the PDF about
 * lists, both keep taking ONE unit-shaped object; this builds it.
 *
 * A single clinic goes through here too, so there is one code path rather than
 * two. In that case every field is the unit's own, untouched.
 *
 * Deliberate choices:
 *  - `price` and `area` are plain sums. The sheet is the authority on each
 *    unit's price, so nothing is recalculated.
 *  - `meterPrice` is only carried across when every clinic shares the same
 *    rate, which is the usual case for two units in one row. When they differ
 *    it is DERIVED from the totals and flagged `blended`, because quoting one
 *    clinic's rate against the combined area would misstate the offer.
 *  - `state` is available only if EVERY part is. A combined offer must fail the
 *    same way a single one does if any clinic has gone.
 *
 * @param {Array<Object>} units one or more sheet units, all on the same floor
 * @returns {Object} a unit-shaped object with a `units` array attached
 */
function combineUnits(units) {
  const list = [...units].sort((a, b) => a.clinic - b.clinic);
  if (!list.length) throw new Error('An offer needs at least one clinic.');

  const floors = new Set(list.map((u) => u.floor));
  if (floors.size > 1) {
    throw new Error('Clinics in one offer must be on the same floor.');
  }
  const dupes = list.map((u) => u.code).filter((c, i, a) => a.indexOf(c) !== i);
  if (dupes.length) throw new Error(`${dupes[0]} is in this offer twice.`);

  const area = list.reduce((s, u) => s + (u.area || 0), 0);
  const price = list.reduce((s, u) => s + u.price, 0);

  const rates = new Set(list.map((u) => u.meterPrice).filter(Boolean));
  const sameRate = rates.size === 1 && list.every((u) => u.meterPrice);
  const meterPrice = sameRate ? [...rates][0] : (area ? round(price / area) : 0);

  const unavailable = list.find((u) => u.state !== 'available');

  return {
    units: list,
    combined: list.length > 1,
    count: list.length,
    codes: list.map((u) => u.code),
    clinics: list.map((u) => u.clinic),
    code: list.map((u) => u.code).join(' + '),
    clinic: list[0].clinic,
    floor: list[0].floor,
    type: new Set(list.map((u) => u.type)).size === 1 ? list[0].type : 'Clinics',
    area,
    price,
    meterPrice,
    /* True when the rate had to be derived, so the UI and the PDF can say so
     * instead of printing "area x rate" and having it not quite foot. */
    blendedRate: list.length > 1 && !sameRate,
    state: unavailable ? unavailable.state : 'available',
    status: unavailable ? unavailable.status : list[0].status,
    heldReason: unavailable ? unavailable.heldReason : undefined,
    /* Which clinic stopped this being offerable, so the refusal can name it
     * rather than reporting every code in the selection. */
    blocker: unavailable || null,
  };
}

/** "13 & 14", "13, 14 & 15" — how the clinics read in a sentence. */
function listAnd(items) {
  const s = items.map(String);
  return s.length < 2 ? (s[0] || '') : `${s.slice(0, -1).join(', ')} & ${s[s.length - 1]}`;
}

/** Add whole months, clamping to the last day when the target month is shorter
 *  (31 Jan + 1 month -> 28/29 Feb, not 2/3 March). */
function addMonths(date, months) {
  const d = new Date(date.getTime());
  const targetDay = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(targetDay, lastDay));
  return d;
}

const fmtDate = (d) =>
  d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/**
 * Build the full payment schedule for a unit under a plan.
 *
 * `contractDate` anchors the calendar: it is the date the proposal is made, so
 * every due date is derived from it (first instalment three months later, then
 * quarterly). Defaults to today.
 *
 * @returns {{rows: Array, summary: Object}}
 */
function buildSchedule(unit, plan, contractDate = new Date()) {
  const price = unit.price;
  const maintenance = round(price * CONFIG.maintenanceRate);
  const rows = [];
  const at = (month) => addMonths(contractDate, month);

  const maintenanceRow = () => ({
    month: CONFIG.maintenanceDueMonth,
    label: `Maintenance (${Math.round(CONFIG.maintenanceRate * 100)}%)`,
    when: monthLabel(CONFIG.maintenanceDueMonth),
    date: at(CONFIG.maintenanceDueMonth),
    amount: maintenance,
    note: 'One year before delivery',
    maintenance: true,
  });

  if (plan.cash) {
    const net = round(price * (1 - plan.discount));
    rows.push({ month: 0, label: 'Cash payment', when: 'On contract', date: at(0), amount: net });
    rows.push({ ...maintenanceRow(), note: 'Calculated on the original price' });
    return {
      rows,
      summary: {
        planLabel: plan.label,
        contractDate,
        originalPrice: price,
        discount: round(price * plan.discount),
        netPrice: net,
        downPayment: net,
        instalmentAmount: 0,
        instalmentCount: 0,
        years: 0,
        maintenance,
        totalPayable: net + maintenance,
      },
    };
  }

  /* Down payment may come in parts — 9MC's 20% plan is 10% on contract and 10%
   * a year later. Single-payment plans are just the one-part case. */
  const downParts = plan.downSchedule || [{ pct: plan.down, month: 0, label: 'Down payment' }];
  const downAmounts = downParts.map((p) => round(price * p.pct));
  const downTotal = downAmounts.reduce((s, n) => s + n, 0);

  const remaining = price - downTotal;
  /* An exclusive offer takes its discount off what is LEFT after the down
   * payment and the later payments, never off the whole price (Muhanad's
   * ruling, 2026-10-21). 1,000,000 on 10/10/10 + 10%: 700,000 remains, 70,000
   * comes off it, 630,000 is spread over the instalments. */
  const discount = plan.remainingDiscount ? round(remaining * plan.remainingDiscount) : 0;
  const financed = remaining - discount;
  const count = plan.years * (12 / CONFIG.instalmentEveryMonths);
  /* Instalments run from delivery on the current plans, from contract on any
   * plan without `afterDelivery`. Either way the first is one quarter in. */
  const start = plan.afterDelivery ? CONFIG.deliveryMonths : 0;
  const per = round(financed / count);
  // Absorb rounding drift in the last instalment so the rows sum exactly.
  const last = financed - per * (count - 1);

  downParts.forEach((p, i) => {
    rows.push({
      month: p.month,
      label: p.label || 'Down payment',
      when: monthLabel(p.month),
      date: at(p.month),
      amount: downAmounts[i],
      down: true,
    });
  });

  for (let i = 1; i <= count; i++) {
    const month = start + i * CONFIG.instalmentEveryMonths;
    rows.push({
      month,
      label: `Instalment ${i} of ${count}`,
      when: monthLabel(month),
      date: at(month),
      amount: i === count ? last : per,
      instalment: true,
    });
  }
  rows.push(maintenanceRow());
  // Same-month ties: down payments first, then instalments, then maintenance.
  const rank = (r) => (r.down ? 0 : r.instalment ? 1 : 2);
  rows.sort((a, b) => a.month - b.month || rank(a) - rank(b));

  return {
    rows,
    summary: {
      planLabel: plan.label,
      contractDate,
      originalPrice: price,
      discount,
      discountRate: plan.remainingDiscount || 0,
      /* What the discount was taken off — printed beside it, so the customer
       * can see 10% of 700,000 is 70,000 and not wonder why it is not 100,000. */
      remainingBeforeDiscount: remaining,
      netPrice: price - discount,
      downPayment: downTotal,
      downParts: downParts.map((p, i) => ({ ...p, amount: downAmounts[i], date: at(p.month) })),
      downPct: plan.down,
      instalmentAmount: per,
      instalmentCount: count,
      years: plan.years,
      afterDelivery: !!plan.afterDelivery,
      deliveryDate: at(CONFIG.deliveryMonths),
      firstInstalmentDate: at(start + CONFIG.instalmentEveryMonths),
      maintenance,
      totalPayable: price - discount + maintenance,
    },
  };
}

/**
 * Group a schedule into year blocks, the way the payment tables present it.
 *
 * Year 1 is the first twelve months after contract, so the quarterly payments
 * at months 3/6/9/12 all belong to it. Anything falling on the contract date
 * itself sits in its own block ahead of them — a down payment is not part of
 * "year one" in the way the sales team reads these tables.
 *
 * Maintenance is not grouped into its year: it closes the schedule, in a
 * block of its own after the last instalment, still carrying its own date
 * (Muhanad, 2026-11-05: "the maintenance should be at the end of the sheet").
 *
 * Percentages are shares of `base`, the unit price. The instalment rows
 * therefore add up to 100% and maintenance shows as the extra that it is,
 * rather than being folded into a denominator nobody quoted.
 *
 * @returns {Array<{year: number, label: string, rows: Array, total: number, pct: number}>}
 */
function scheduleByYear(rows, base) {
  const yearOf = (r) => (r.maintenance ? Infinity : r.month === 0 ? 0 : Math.ceil(r.month / 12));
  const labelOf = (y) => (y === Infinity ? '' : y === 0 ? 'On contract' : `Year ${y}`);
  const blocks = [];

  for (const r of rows) {
    const year = yearOf(r);
    let block = blocks.find((b) => b.year === year);
    if (!block) {
      block = { year, label: labelOf(year), rows: [], total: 0 };
      blocks.push(block);
    }
    block.rows.push({ ...r, pct: base ? (r.amount / base) * 100 : 0 });
    block.total += r.amount;
  }

  blocks.sort((a, b) => a.year - b.year);
  for (const b of blocks) b.pct = base ? (b.total / base) * 100 : 0;
  return blocks;
}

/** "3.21%" — two decimals throughout so the column stays a readable stack. */
const fmtPct = (n) => `${(n || 0).toFixed(2)}%`;

/**
 * A rate held as a fraction, written as a percentage: 0.07 -> "7%".
 *
 * Not just `frac * 100`: in floating point that gives 7.000000000000001, which
 * had been reaching the offer PDF. Rounding to four decimals kills the noise
 * while leaving room for a real fractional rate like 12.5%.
 */
const pctLabel = (frac) => `${+(frac * 100).toFixed(4)}%`;

/** 0 -> "On contract", 3 -> "Month 3", 12 -> "Year 1", 18 -> "Year 1 + 6 months". */
function monthLabel(m) {
  if (m === 0) return 'On contract';
  if (m % 12 === 0) return `Year ${m / 12}`;
  if (m < 12) return `Month ${m}`;
  const y = Math.floor(m / 12), r = m % 12;
  return `Year ${y} + ${r} month${r === 1 ? '' : 's'}`;
}

const fmt = (n) =>
  new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Math.round(n));

const fmtMoney = (n) => `${fmt(n)} ${CONFIG.currency}`;

/** Sanity check used by the tests and at load: every schedule must sum correctly. */
function scheduleTotal(rows) {
  return rows.reduce((s, r) => s + r.amount, 0);
}

if (typeof module !== 'undefined') {
  module.exports = { buildSchedule, monthLabel, scheduleTotal, scheduleByYear, fmt, fmtMoney, fmtPct, pctLabel, addMonths, fmtDate, combineUnits, listAnd };
}
