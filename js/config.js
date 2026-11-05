/* Project definitions. Everything a non-developer might need to change is here.
 *
 * The app is multi-project: the sales agent picks a project first, then a floor,
 * then a unit. Each project carries its own inventory sheet, floors and
 * commercial terms, because those differ between Eliwah's developments.
 *
 * `CONFIG` is the *active* project. app.js reassigns it when the agent picks
 * one; every other module reads CONFIG at call time, so they follow along.
 */

/* Shared across every project. */
const GLOBAL = {
  currency: 'EGP',

  /* Status strings that mean "this unit can be sold". Matching is
   * case/space-insensitive, so a stray "available " from the ops team still
   * works — but anything unrecognised is treated as NOT available, which is the
   * safe direction to fail: better to hide a free unit than to sell a sold one. */
  availableStatuses: ['available', 'free', 'open'],
  reservedStatuses: ['reserved', 'on hold', 'hold', 'blocked'],

  /* ------------------------------------------------------------ analytics --
   * Where an issued offer is recorded. SHIPPED DISABLED: with no `url` and
   * `key`, js/telemetry.js does nothing at all, so this can go live before the
   * backend exists and be switched on by editing two lines.
   *
   * It sits on GLOBAL, so EMC and 9MC share one endpoint. WHICH project an
   * offer belongs to is deliberately NOT set here — it is read from the active
   * CONFIG.id when the offer goes out, because one app serves both projects and
   * a constant here would file every 9MC offer under EMC.
   *
   * `key` is the Supabase ANON key and it is PUBLIC — it sits in the page
   * source of a static site, and there is no way around that. It is safe only
   * because the table's row-level security grants anon INSERT and nothing else,
   * so it cannot read back a single row. Never put the service_role key here;
   * that one bypasses RLS and would expose every project's activity. */
  telemetry: {
    url: 'https://ctlavvvxchusvqxbcmac.supabase.co/rest/v1/offer_events',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0bGF2dnZ4Y2h1c3ZxeGJjbWFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMDE1MTYsImV4cCI6MjEwMjY3NzUxNn0.UsyG7D8LRh0Abno0k7QfrZ96MqjJM6FvMj8jeB8Q_c4',
    version: 'eliwah-offers-v17',  // set to the sw.js cache name on each deploy
  },
};

/**
 * Floors that are the same layout repeated up a tower.
 *
 * 9MC's clinic floors run third to ninth and are identical — only the floor
 * digit in the unit code changes, so MC322 and MC922 are the same room seven
 * floors apart. They therefore share one drawing and one set of pins.
 *
 * `released: false` is only the fallback label: app.js treats a floor as live
 * the moment the sheet has rows for it, so operations can open a new floor by
 * adding rows and nothing here needs editing.
 */
const repeatedFloors = (keys, plan, use = 'Medical') => keys.map((key) => ({
  key,
  label: `${key} Floor`,
  use,
  plan,
  released: false,
}));

/* --------------------------------------------------------- payment plans --
 * Eliwah Group's two payment plans, the same on BOTH projects (Muhanad,
 * 2026-11-05). They replace every earlier plan: the 7- to 10-year plans, the
 * three exclusive offers and Cash are all gone.
 *
 * HOW THEY WORK. The down payment and the payment after one year are shares of
 * the ORIGINAL price. The discount comes off what REMAINS after both, and the
 * rest is paid in 16 equal quarterly instalments, the first three months after
 * DELIVERY, so the last falls four years after delivery. A 1,000,000 unit:
 *   15/15: 150,000 down, 150,000 after a year, 20% off the remaining 700,000
 *          = 140,000 saved, 560,000 as 16 x 35,000
 *   20/20: 200,000 down, 200,000 after a year, 30% off the remaining 600,000
 *          = 180,000 saved, 420,000 as 16 x 26,250
 * Maintenance stays 10% of the original price, one year before delivery.
 *
 * Neither plan has an end date. `validUntil` still works if one is ever added
 * to a plan: it then leaves the app by itself after that day, Cairo time.
 */
const PAYMENT_PLANS = [
  { id: 'dp15', label: '15% Down Payment', down: 0.30, years: 4, afterDelivery: true,
    remainingDiscount: 0.20,
    downSchedule: [
      { pct: 0.15, month: 0,  label: 'Down payment (15%)' },
      { pct: 0.15, month: 12, label: 'After one year (15%)' },
    ],
    blurb: '15% down payment and 15% after one year, then a 20% discount on the remaining amount, which is paid quarterly over 4 years starting three months after delivery' },
  { id: 'dp20', label: '20% Down Payment', down: 0.40, years: 4, afterDelivery: true,
    remainingDiscount: 0.30,
    downSchedule: [
      { pct: 0.20, month: 0,  label: 'Down payment (20%)' },
      { pct: 0.20, month: 12, label: 'After one year (20%)' },
    ],
    blurb: '20% down payment and 20% after one year, then a 30% discount on the remaining amount, which is paid quarterly over 4 years starting three months after delivery' },
];

/**
 * Today's date in Cairo, as 'YYYY-MM-DD'. An offer ends at Cairo midnight
 * whatever zone the agent's phone is set to.
 *
 * If the phone cannot give Cairo time, assume the latest Cairo can be (UTC+3)
 * so an offer ends a little early rather than running past its date.
 */
function cairoToday(now = new Date()) {
  try {
    const s = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(now);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  } catch (e) { /* fall through */ }
  return new Date(now.getTime() + 3 * 3600e3).toISOString().slice(0, 10);
}

/** A plan with no end date is always live; an offer is live up to and including its last day. */
const planIsLive = (plan, today = cairoToday()) => !plan.validUntil || today <= plan.validUntil;

const PROJECTS = [
  {
    ...GLOBAL,
    id: 'emc',
    name: 'EMC',
    /* "EastHUB", not "Eliwah" — confirmed by the user 2026-08-22. This said
     * Eliwah Medical Center from the first build and it was wrong, so every
     * offer issued before this date carries the wrong project name. */
    subtitle: 'EastHUB Medical Center',
    location: 'El Yasmeen, New Cairo',
    blurb: 'Multi-specialty medical center · G+3',
    card: 'assets/pdf/hero.jpg',
    live: true,
    planKey: 'emc',                   // geometry set in js/plan.js
    heroImage: 'assets/pdf/hero.jpg',
    planPrint: 'assets/pdf/plan-3rd.jpg',
    tagline: 'THE FUTURE OF HEALTHCARE',

    /* Everything the PDF prints about the project itself. All of it comes from
     * the client's own fact sheet — nothing here is written by us, because it
     * goes out over Eliwah's name. `story` is page 2, `place` is page 3. */
    story: {
      title: 'More than a medical center',
      text: 'EMC is a modern multi-specialty medical center designed to deliver comprehensive outpatient healthcare in one '
        + 'location. Professionally managed and operated to international healthcare standards, it combines an expert medical '
        + 'team, advanced medical technology and a fully digital patient journey — from online booking and electronic medical '
        + 'records through to consultation, diagnostics and follow-up care.',
      advantages: [
        'Multi-specialty medical clinic', 'Professional clinic management',
        'Patient-centered care', 'Leading insurance partnerships',
        'Digital appointment management', 'Electronic medical records',
        'Executive health checkups', "Women's & children's healthcare",
      ],
      renders: ['assets/pdf/render-street.jpg', 'assets/pdf/render-plaza.jpg'],
    },

    place: {
      heading: 'El Yasmeen, New Cairo',
      map: 'assets/pdf/map.jpg',
      // Only the landmarks actually labelled on the map itself.
      note: 'On Al Sadat Axis  ·  Manchester International School  ·  Salahaldin International School',
    },

    contact: { web: 'www.eliwahgroup.com', address: 'El Yasmeen, New Cairo' },

    /* ---- the WhatsApp post (js/post.js) ----
     * `body` is the project story that goes out under a unit in "long" mode. It
     * is TRANSCRIBED FROM THE SALES TEAM'S OWN POST (2026-08-22), not written
     * here — it goes out over Eliwah's name and the team is already sending
     * this exact wording by hand. Edit it here and every agent's post changes;
     * that is the point of the feature.
     *
     * The project is "EastHUB Medical Center". Confirmed by the user
     * 2026-08-22, settling a disagreement between the sales team's own post and
     * this file, which had said "Eliwah Medical Center" since the first build —
     * and had therefore printed the wrong name on every offer issued so far. */
    post: {
      title: '🏥 EMC | EastHUB Medical Center',
      place: 'New Cairo',
      unitNoun: 'عيادة طبية',
      unitNounEn: 'Medical clinic',
      body: `في EMC احنا مش بنبني مركز طبي وبس… احنا بنبني منظومة طبية متكاملة، لأن نجاح أي مشروع بيبدأ من اختيار الشركاء الصح.

وعشان كده اخترنا نخبة من أفضل المتخصصين في كل جزء في المشروع.

🏗 Engineering Consultant
OY Studio
الاستشاري الهندسي اللي صمم المشروع على أحدث المعايير العالمية، عشان يقدم بيئة طبية عصرية بتجمع بين الجودة والابتكار والاستدامة.

🏢 Commercial Management & Operation
HPM × One Way
إدارة وتشغيل احترافي للمشروع، بيرفع نسب الإشغال وبيزود القيمة الاستثمارية، وبيقدم تجربة مميزة للملاك والأطباء والزوار.

💻 Technology Partner
VOOM
شريك التكنولوجيا المسؤول عن تطبيق أحدث حلول Smart Building و Digital Twin والتحول الرقمي.

📊 Medical Financial & Feasibility Consultant
تشاور للاستشارات المالية ودراسات الجدوى للمشروعات الطبية، المسؤولة عن الدراسات المالية والتشغيلية، وبناء نموذج اقتصادي يضمن استمرار المشروع وأعلى عائد.`,
      /* The English post (Muhanad, 2026-11-05), translated from the Arabic above. */
      bodyEn: `At EMC, we are not just building a medical center… we are building a complete healthcare ecosystem, because the success of any project starts with choosing the right partners.

That is why we chose some of the best specialists for every part of the project.

🏗 Engineering Consultant
OY Studio
The engineering consultant who designed the project to the latest international standards, creating a modern medical environment that brings together quality, innovation and sustainability.

🏢 Commercial Management & Operation
HPM × One Way
Professional management and operation that raises occupancy and investment value, and delivers an outstanding experience for owners, doctors and visitors.

💻 Technology Partner
VOOM
The technology partner responsible for the latest Smart Building, Digital Twin and digital transformation solutions.

📊 Medical Financial & Feasibility Consultant
Tashawor (تشاور), financial consulting and feasibility studies for medical projects: responsible for the financial and operational studies, and for an economic model that secures the project's continuity and the highest return.`,
    },

    /* Live inventory. Published via File > Share > Publish to web > CSV.
     * gviz is primary: it echoes the caller's Origin (so fetch works from any
     * host) and sends Cache-Control: no-cache, so every load is current.
     * The /export endpoint is the fallback — same data, one redirect. */
    sheetId: '1NBz7U_SXfGJjnPQXMvEmUmhNTv3RnjEFJc0-JUS7Wlk',
    sheetTab: 'Third',
    get sheetUrls() {
      return [
        `https://docs.google.com/spreadsheets/d/${this.sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(this.sheetTab)}`,
        `https://docs.google.com/spreadsheets/d/${this.sheetId}/export?format=csv`,
      ];
    },

    /* Ground and First are retail, Second and Third are medical.
     * `released: false` floors render as "Coming Soon" — but this is only the
     * fallback label. If the sheet ever contains rows for a floor, that floor
     * goes live automatically; see app.js. Nothing here needs editing for that. */
    floors: [
      { key: 'Ground', label: 'Ground Floor', use: 'Retail',  plan: null, released: false },
      { key: 'First',  label: 'First Floor',  use: 'Retail',  plan: null, released: false },
      { key: 'Second', label: 'Second Floor', use: 'Medical', plan: 'assets/plan-3rd.jpg', released: false },
      { key: 'Third',  label: 'Third Floor',  use: 'Medical', plan: 'assets/plan-3rd.jpg', released: true },
    ],

    /* Commercial terms, as given by Eliwah Group. Delivery moved from 2.5 to 3
     * years with the new plans (Muhanad, 2026-11-05). Maintenance is a single
     * payment one year before delivery; rounding is absorbed by the final
     * instalment; no extra fees. */
    deliveryMonths: 36,               // 3 years
    maintenanceRate: 0.10,            // 10% of the original (pre-discount) price
    maintenanceDueMonth: 24,          // one year before delivery
    instalmentEveryMonths: 3,         // quarterly

    /* Every plan, expired offers included. The app reads `plans`, below, which
     * drops an offer the day after it ends. */
    allPlans: PAYMENT_PLANS,
    get plans() { return this.allPlans.filter((p) => planIsLive(p)); },
  },

  {
    ...GLOBAL,
    id: 'mc9',
    name: '9MC',
    subtitle: '99 Medical Center',
    location: 'MU23, New Capital',
    blurb: '37 clinics per floor · third to ninth',
    card: 'assets/projects/9mc.jpg',
    live: true,
    planKey: 'mc9',
    /* Deliberately NOT the card render. That one has the Eliwah logo and the
     * 9MC badge baked into its corners, and the cover crops the top off a
     * 16:9 image, so both got sliced in half. This render is clean, which lets
     * the PDF place the branding itself and match EMC's cover. */
    heroImage: 'assets/pdf/render-9mc-aerial.jpg',
    planPrint: 'assets/pdf/plan-9mc.jpg',
    tagline: 'THE FUTURE OF HEALTHCARE',

    /* From the 9MC fact sheet — its own wording, not EMC's. Before this existed
     * the 9MC offer printed EMC's description, EMC's renders and a map of New
     * Cairo, which is the wrong city. */
    story: {
      title: 'A complete healthcare destination',
      text: 'A comprehensive healthcare destination that brings together medical clinics, laboratories, diagnostic imaging, '
        + 'pharmacies and a full range of healthcare services under one roof. Managed and operated by a specialized healthcare '
        + 'management company in accordance with international best practices, with a fully digital patient journey from '
        + 'appointment booking through consultation, treatment and follow-up.',
      advantages: [
        '30+ medical specialties', 'Professional healthcare operator',
        'AI-powered healthcare', 'Smart medical center',
        '9MC mobile app', 'Leading insurance network',
        'Executive health check center', 'Advanced diagnostics & imaging',
      ],
      renders: ['assets/pdf/render-9mc-street.jpg', 'assets/pdf/render-9mc-aerial.jpg'],
    },

    place: {
      heading: 'MU23, New Capital',
      map: 'assets/pdf/map-9mc.jpg',
      text: '9MC is strategically located in the heart of MU23, the main gateway to the New Administrative Capital, '
        + 'positioned between the residential districts, the Government District and the Central Business District (CBD), '
        + 'and adjacent to the International Sports City.',
      note: 'Green River  ·  Iconic Tower  ·  Medical City  ·  Knowledge City  ·  Sports City',
    },

    contact: {
      web: 'www.eliwahgroup.com',
      address: 'MU23, New Capital',
      // No phone number on the offer — removed at the client's request
      // (2026-08-13). pdf.js filters out absent fields, so the footer just
      // closes up. Do not put one back without asking.
      email: '9mc@eliwahgroup.com',
    },

    /* Transcribed from the 9MC sales post (2026-08-22) — its own wording, not
     * EMC's, for the same reason `story` is: before that existed the 9MC offer
     * printed EMC's description and a map of the wrong city.
     *
     * `finish` is a 9MC-only line. Its clinics are sold finished and furnished
     * and the team leads with that, because it is the difference between this
     * project and a shell unit down the road. EMC has no equivalent. */
    post: {
      title: '🏥 9MC | The Future of Healthcare',
      place: 'MU23, New Capital',
      unitNoun: 'عيادة طبية',
      unitNounEn: 'Medical clinic',
      finish: 'عيادة متشطبة ومفروشة فرش طبي',
      finishEn: 'Fully finished and furnished with medical furniture',
      closing: 'The Future of Healthcare… Starts Here.',
      body: `📍 على محور الأمل الرئيسي، بين الحي السكني الثاني والثالث، في قلب MU23… مشروع هيغيّر مفهوم الـ Medical Center في العاصمة الإدارية.

في وسط أعلى كثافة سكانية في المنطقة، أكتر من 300,000 نسمة… بدأنا بأهم خطوة في أي مشروع ناجح:
🤝 اختيار الشركاء الصح.

━━━━━━━━━━

🏥 Medical Operator | Healthy Care
من أقوى شركات تشغيل وإدارة المراكز الطبية في مصر، بخبرة كبيرة وسجل ناجح في تشغيل مشروعات طبية كتير. Healthy Care هي اللي هتقود التشغيل جوه 9MC بأعلى المعايير، وتضمن إن المشروع يبدأ تشغيل فعلي من يوم الافتتاح.

━━━━━━━━━━

ليه 9MC مختلف؟

لأننا مش بنبيع عيادات وبس… احنا بنبني وجهة طبية متكاملة (Healthcare Destination) قايمة على تشغيل حقيقي، وأقوى الشركاء، وأحدث التكنولوجيا.

وعشان كده المشروع بيقدم:

✅ منظومة تشغيل احترافية جاهزة من يوم الافتتاح.
✅ تشغيل وإدارة Healthy Care، صاحبة الخبرة في تشغيل المراكز الطبية في كل مصر.
✅ تطبيق خاص بـ 9MC لإدارة المشروع بالكامل، وحجز المواعيد، والخدمات الطبية، وربط المرضى بالأطباء من أول يوم.
✅ أحدث تقنيات Smart Healthcare و Digital Twin والذكاء الاصطناعي في الإدارة والتشغيل.
✅ تصميم متوافق مع متطلبات الجودة والاعتماد الصحي GAHAR، مع العمل على استيفاء الاشتراطات.
✅ تشغيل حقيقي على أرض الواقع، بيرفع نسب التشغيل والقيمة الاستثمارية للوحدات، وبيقدم تجربة متكاملة للطبيب والمريض والمستثمر.

━━━━━━━━━━

9MC مش مجرد مبنى فيه عيادات… ده وجهة طبية متكاملة بتجمع بين:

✔️ تصميم عالمي.
✔️ إدارة وتشغيل احترافي.
✔️ تكنولوجيا ذكية.
✔️ تشغيل طبي بقيادة Healthy Care.
✔️ تطبيقات ذكية ومنظومة رقمية متكاملة من أول يوم.

دي مش مجرد بداية مشروع… دي بداية معيار جديد للمشروعات الطبية في مصر.`,
      /* The English post (Muhanad, 2026-11-05), translated from the Arabic above. */
      bodyEn: `📍 On the main Al Amal Axis, between the Second and Third Residential Districts, in the heart of MU23… a project set to redefine the Medical Center in the New Administrative Capital.

In the area's highest population density, more than 300,000 residents… we started with the most important step in any successful project:
🤝 Choosing the right partners.

━━━━━━━━━━

🏥 Medical Operator | Healthy Care
One of the strongest medical center operators in Egypt, with wide experience and a successful track record across many medical projects. Healthy Care will lead operations inside 9MC to the highest standards, and make sure the project is truly operating from opening day.

━━━━━━━━━━

Why is 9MC different?

Because we don't just sell clinics… we are building a complete Healthcare Destination, built on real operation, the strongest partners and the latest technology.

That is why the project offers:

✅ A professional operating system, ready from opening day.
✅ Operation and management by Healthy Care, experienced in running medical centers across Egypt.
✅ A dedicated 9MC app to manage the whole project, book appointments and medical services, and connect patients with doctors from day one.
✅ The latest Smart Healthcare, Digital Twin and AI technologies in management and operation.
✅ A design aligned with GAHAR quality and health accreditation requirements, with work under way to meet them.
✅ Real operation on the ground that raises occupancy and the investment value of the medical units, with a complete experience for doctor, patient and investor.

━━━━━━━━━━

9MC is not just a building with clinics… it is a complete healthcare destination that brings together:

✔️ World-class design.
✔️ Professional management and operation.
✔️ Smart technology.
✔️ Medical operation led by Healthy Care.
✔️ Smart apps and a fully integrated digital system from day one.

This is not just the start of a project… it is the start of a new standard for medical projects in Egypt.`,
    },

    sheetId: '17E11ww-CyTDu8ro4xXRiEji2COiv-CpTNTRAvVb8qtY',
    sheetTab: '',                     // first tab
    get sheetUrls() {
      const tab = this.sheetTab ? `&sheet=${encodeURIComponent(this.sheetTab)}` : '';
      return [
        `https://docs.google.com/spreadsheets/d/${this.sheetId}/gviz/tq?tqx=out:csv${tab}`,
        `https://docs.google.com/spreadsheets/d/${this.sheetId}/export?format=csv`,
      ];
    },

    /* Third to ninth are clinic floors and all the same drawing — see
     * repeatedFloors above. Ninth is flagged released because it is the floor
     * currently selling; the rest light up on their own as soon as operations
     * put rows for them in the sheet. */
    floors: [
      ...repeatedFloors(['Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'], 'assets/plan-9mc.jpg'),
      { key: 'Ninth', label: 'Ninth Floor', use: 'Medical', plan: 'assets/plan-9mc.jpg', released: true },
    ],

    /* Delivery is 3.5 years. Maintenance is 10% of the original price, one
     * year before delivery, on both plans (Muhanad, 2026-11-05). */
    deliveryMonths: 42,               // 3.5 years
    maintenanceRate: 0.10,
    maintenanceDueMonth: 30,          // one year before delivery
    instalmentEveryMonths: 3,

    /* Every plan, expired offers included. The app reads `plans`, below, which
     * drops an offer the day after it ends. */
    allPlans: PAYMENT_PLANS,
    get plans() { return this.allPlans.filter((p) => planIsLive(p)); },

    /* Units withheld from sale regardless of what the sheet says. They still
     * show on the plan (greyed, with the reason) so nobody wonders where they
     * went, but they cannot be selected or put in an offer. Add entries here as
     * `CODE: 'reason shown to the agent'`. */
    excludedUnits: {},

    /* Corrections applied on top of the sheet, per unit — `CODE: { area, reason }`.
     *
     * For when the sheet and the architectural drawing disagree and the drawing
     * has been accepted as right. An override replaces the area and re-derives
     * the meter price from the total price, so the offer still foots: area ×
     * meter price = the price operations set. The total price is never
     * overridden; that number belongs to the sheet.
     *
     * Empty on purpose. MC922 used to be here, forcing the drawing's 19 m² over
     * the sheet's 23 m². Operations have since confirmed 23 m² is correct and
     * withdrawn the unit, so the override was wrong and has been removed — the
     * app follows the sheet. The 2026-10-01 drawing now prints 23 m² for clinic
     * 22 too, so the two sources agree if the unit returns. */
    unitOverrides: {},
  },
];

/** The active project. Reassigned by app.js when the agent picks one. */
let CONFIG = PROJECTS[0];

function setProject(id) {
  CONFIG = PROJECTS.find((p) => p.id === id) || PROJECTS[0];
  return CONFIG;
}

if (typeof module !== 'undefined') module.exports = { CONFIG, PROJECTS, setProject, cairoToday, planIsLive };
