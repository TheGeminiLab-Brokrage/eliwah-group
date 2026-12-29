/* ------------------------------------------------------------------
   ELIWAH GROUP: the sales app. Everything the pages read.

   Where each value came from is in BRANDING.md: nothing here is
   invented. Nothing prints on a customer's document in this first
   version: there is no offer and no price.
   After any change: node scripts/apply-config.js
   ------------------------------------------------------------------ */

var CONFIG = {
  build: 47,

  brand: {
    name: 'Eliwah Group',
    short: 'Eliwah Group',
    logo: 'img/brand-logo.svg',
    /* the monogram alone: the header on a phone, where the full lockup is too small to read */
    logoMark: 'img/eg-mark.svg',
    headScript: 'Eliwah',
    headCaps: 'Group',
    tagline: 'Our story started 15 years ago',
    /* Build 2 (his rulings 2026-11-21): navy and white lead; lime only as a thin
       detail. The day and night colours themselves are in css/eliwah.css (tokens);
       these feed the app icon (white monogram on navy) and apply-config's checks. */
    ground: '#061D5A',
    groundDeep: '#041442',
    groundLift: '#0B2872',
    accent: '#FFFFFF',
    accentDeep: '#061D5A',
    muted: '#A3AFCB',
    font: "'Montserrat', system-ui, sans-serif",
    script: "'Cormorant Garamond', Georgia, serif",
    fontsHref: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600&family=Cormorant+Garamond:wght@500;600&display=swap',
    /* the EG monogram, exactly as the logo draws it (two shapes: the top bar and the G) */
    mark: 'M -0.783 -0.369 C -0.782 -0.474 -0.782 -0.579 -0.781 -0.685 L -0.778 -1 L 0.783 -0.997 L 0.783 -0.728 L -0.539 -0.734 C -0.538 -0.734 -0.542 -0.509 -0.542 -0.509 C -0.569 -0.509 -0.612 -0.505 -0.66 -0.481 C -0.728 -0.448 -0.767 -0.395 -0.783 -0.369 M 0.783 -0.328 L -0.551 -0.328 C -0.57 -0.328 -0.642 -0.325 -0.705 -0.271 C -0.778 -0.208 -0.781 -0.123 -0.781 -0.109 C -0.781 0.259 -0.781 0.627 -0.775 0.995 L 0.76 1 L 0.755 0.249 L 0.002 0.244 L 0.002 0.447 L 0.542 0.447 L 0.542 0.775 L -0.544 0.775 L -0.544 0.014 C -0.544 0.01 -0.547 -0.012 -0.537 -0.037 C -0.537 -0.037 -0.53 -0.054 -0.515 -0.069 C -0.477 -0.107 -0.435 -0.1 -0.429 -0.1 C -0.037 -0.099 0.391 -0.099 0.783 -0.099 Z',
    /* the monogram's solid block (its outer edges): the sign-in opens through it and
       "Access granted" grows it. The monogram itself has open counters, which would
       never cover the screen. */
    markSolid: 'M -0.783 -1 L 0.783 -1 L 0.783 1 L -0.783 1 Z',
    sky: false
  },

  /* DEMO accounts, until Eliwah Group sends the sales team */
  usersDemo: true,
  users: [
    /* 9 Dec 2026, his word: "remove the manager account that is in the link" — one demo account, the sales agent */
    { email: 'sales@eliwah.demo', code: 'eliwah2026', name: 'Demo Sales Agent', role: 'sales' }
  ],
  /* Main Marks' roles (mainmarks-app js/config.js), the same words and the same rights, since build 13 */
  roles: {
    sales:         { label: 'Sales agent',   canOffer: true,  canSeeTeam: false, canSeeAll: false },
    sales_manager: { label: 'Sales manager', canOffer: true,  canSeeTeam: true,  canSeeAll: false },
    director:      { label: 'Director',      canOffer: true,  canSeeTeam: true,  canSeeAll: true },
    cco:           { label: 'CCO',           canOffer: false, canSeeTeam: true,  canSeeAll: true },
    admin:         { label: 'Admin',         canOffer: false, canSeeTeam: false, canSeeAll: true },
    /* 10 Dec 2026 (his word: "she is from the marketing team not sales", his pick "offers and posts only"): offers and
       WhatsApp posts for marketing; no activity, no record, nothing counted, no team (db/08_marketing_role.sql) */
    marketing:     { label: 'Marketing',     canOffer: true,  canSeeTeam: false, canSeeAll: false }
  },

  /* STORE:START */
  /* THE STORE (build 13, 9 Dec 2026, his word: "create a new Supabase account where we will have the account for
     Eliwah Group"): Supabase account eliwahsalesapp@gmail.com, organization Eliwah Group, project eliwah-sales.
     Main Marks' own database, copied table for table (Eliwah App/db/). Where this block is present, people sign in
     as themselves (accounts made by the admin, no sign-up) and every offer and entry is saved under their name.
     `key` is the PUBLIC key: safe in a public file, because the database hands a stranger nothing (its rules).
     No other key ever goes here. login.html?store=demo switches one browser back to the demo accounts. */
  store: {
    url: 'https://ibcmfkdngcilojqpdnvz.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImliY21ma2RuZ2NpbG9qcXBkbnZ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4MTU4NzksImV4cCI6MjExMjM5MTg3OX0.Y--BqEESFVr7uq7u4pLu-xmXAGiwJ7SbbJ-b3GMKGZY'
  },
  /* STORE:END */

  demo: {
    headline: 'Sign in, choose a project, and watch <b>each card light its floors</b>.',
    howto: 'This is the real app, running inside an iPhone. Tap the phone to open it. Sign in, tap a project, then swipe the cards: Commercial lights the shop floors, Clinics the medical floors, Administrative the office floors.'
  },

  /* PAYMENT PLANS (9 Dec 2026). Source: Eliwah's "New Payment Plan Offers - Update-2.pdf", the client's two voice
     notes of 1 Dec 2026 (EMC, then 9MC) and Muhanad's rules of 9 Dec 2026. Worked out by js/payplan.js.
     All shares of the unit's TOTAL price (the list's "Total unit price"). Every instalment QUARTERLY and equal.
       down       paid today
       bulks      one-off payments, month after today
       rest       what remains after the down payment and the bulks: less `off`% (a discount on the REMAINING),
                  then equal quarters over `years`, the first at `firstMonth`
       rent       rent income to the client: `pct`% of the total price at the end of each of the first `years` years
     The 10% plan's first quarter is 3 months after today; the 15% plan's instalments start after 3 years.
     Nothing is written about rent after delivery (his word, 9 Dec). The same three plans for every line of a project. */
  paymentPlans: {
    /* New Cairo: East Hub · EMC (PDF p.2-4, voice note 1) */
    cairo: [
      { id: 'rent', name: '10% down · 6 years · rent income', nameAr: '10% مقدم · 6 سنوات · عائد إيجاري', down: 10, bulks: [],
        rest: { years: 6, firstMonth: 3, off: 0 }, rent: { pct: 4, years: 3 } },
      { id: 'pay15', name: '15% down · 20% off the rest · 4 years', nameAr: '15% مقدم · خصم 20% على المتبقي · 4 سنوات', down: 15,
        bulks: [{ month: 6, pct: 5 }, { month: 12, pct: 5 }, { month: 18, pct: 5 }],
        rest: { years: 4, firstMonth: 36, off: 20 } },
      { id: 'std', name: 'Standard · 10% down · 7 years', nameAr: '10% مقدم · 7 سنوات', down: 10, bulks: [],
        rest: { years: 7, firstMonth: 3, off: 0 } }
    ],
    /* New Capital: Key Mall, Circle Mall (and Blue Sky) (PDF p.5, 6, 9) */
    capital: [
      { id: 'rent', name: '10% down · 7 years · rent income', nameAr: '10% مقدم · 7 سنوات · عائد إيجاري', down: 10, bulks: [],
        rest: { years: 7, firstMonth: 3, off: 0 }, rent: { pct: 5, years: 3 } },
      { id: 'pay15', name: '15% down · 20% off the rest · 5 years', nameAr: '15% مقدم · خصم 20% على المتبقي · 5 سنوات', down: 15,
        bulks: [{ month: 6, pct: 5 }, { month: 12, pct: 5 }, { month: 18, pct: 5 }],
        rest: { years: 5, firstMonth: 36, off: 20 } },
      { id: 'std', name: 'Standard · 10% down · 8 years', nameAr: '10% مقدم · 8 سنوات', down: 10, bulks: [],
        rest: { years: 8, firstMonth: 3, off: 0 } }
    ],
    /* New Capital: 99 Mall · 9MC (PDF p.7-9; voice note 2: "15% today, 5 after 6 months, 10 after a year") */
    capital99: [
      { id: 'rent', name: '10% down · 7 years · rent income', nameAr: '10% مقدم · 7 سنوات · عائد إيجاري', down: 10, bulks: [],
        rest: { years: 7, firstMonth: 3, off: 0 }, rent: { pct: 4, years: 3 } },
      { id: 'pay15', name: '15% down · 20% off the rest · 4 years', nameAr: '15% مقدم · خصم 20% على المتبقي · 4 سنوات', down: 15,
        bulks: [{ month: 6, pct: 5 }, { month: 12, pct: 10 }],
        rest: { years: 4, firstMonth: 36, off: 20 } },
      { id: 'std', name: 'Standard · 10% down · 8 years', nameAr: '10% مقدم · 8 سنوات', down: 10, bulks: [],
        rest: { years: 8, firstMonth: 3, off: 0 } }
    ]
  },

  /* INCENTIVES for the WhatsApp post (9 Dec 2026, his word; Eliwah's "Commation" slides): the brokerage SALES agent's
     and MANAGER's incentive, % of the final price (after the discount). The company commission is deliberately NOT
     here: it is never written in a post, and this file is published with the app. */
  incentives: {
    capital: { sales: 2, manager: 1 },
    capital99: { sales: 2, manager: 1 },
    cairo: { sales: 1.5, manager: 0.5 }
  },

  projects: [
    {
      id: 'n99',
      /* build 12: the Arabic offer's words (his word, 9 Dec: the post or the PDF in Arabic) */
      ar: { place: 'العاصمة الإدارية الجديدة', where: 'MU23 · قطعة N1', kind: 'برجان',
        facts: [['الإنشاء', 'أرضي + 9 أدوار + 2 بدروم جراج'], ['البرجان', '99 Mall (إداري) · 9MC (عيادات)'], ['المساحات', 'تبدأ من 22 م²'], ['البلازا', '4,000 م²']],
        lines: { commercial: ['تجاري', 'محلات · مطاعم وكافيهات'], clinics: ['عيادات', 'طبي'], admin: ['إداري', 'مكاتب'] } },
      /* 9 Dec 2026, his word: "close 9MC and EMC lights" while the product type is chosen; Circle keeps them */
      lights: false,
      location: 'img/loc-capital.jpg',
      plans: 'capital99',
      /* his word, 9 Dec 2026 (the old offer app's rule, 5 Nov): maintenance 10% of the list price, one year before delivery (3.5 years) */
      maintenance: { pct: 10, month: 30 },
      name: '99 Mall · 9MC',
      logo: 'img/n99-logo.svg',
      place: 'New Capital',
      where: 'MU23 · Plot N1',
      kind: 'Two towers',
      /* build 22 (his brief, 12 Dec 2026): the projects card = Main Marks' card: its type word on the picture, a short
         description, then a few details. The picture is his render, shown whole (never cropped or zoomed); the offer
         PDF keeps its wide picture (offerPic) */
      cardKind: 'Mixed-use tower',
      blurb: 'Two towers on shared shopping floors: 99 Mall for offices, 9MC for clinics, around a 4,000 m² plaza.',
      cardFacts: [
        { k: 'Uses', v: 'Shops · clinics · offices' },
        { k: 'Building', v: 'Ground + 9 floors' },
        { k: 'Spaces', v: 'From 22 m²' },
        { k: 'Plaza', v: '4,000 m²' }
      ],
      card: 'img/n99-card.jpg',
      offerPic: 'img/n99-offer.jpg',
      /* 13 Dec 2026, his word: the WhatsApp post picture is the project card render too (the PDF cover already is) */
      postPic: 'img/n99-card.jpg',
      /* ground: the Night page colour (build 4). The card's logo grows on it and the
         project page arrives on it, so the hand-over has no colour step (build 3's
         #1B1A1A grey did). 'place' groups the projects page's tabs. */
      ci: { ground: '#070B15', ink: '#ffffff', gold: '#A8D957' },
      facts: [
        { k: 'Structure', v: 'Ground + 9 floors + 2 parking levels' },
        { k: 'Towers', v: '99 Mall (offices) · 9MC (clinics)' },
        { k: 'Spaces', v: 'From 22 m²' },
        { k: 'Plaza', v: '4,000 m²' }
      ],
      factsSource: 'Eliwah Group company profile (99 Mall and 9MC pages); 99 Mall fact sheet p.8.',
      planStep: 'Choose a floor',
      stage: {
        /* build 22 (his word, 12 Dec 2026): his render 99 Mall (11) is the card and stays on the project page, whole.
           Lights are off for 99 Mall (lights: false), so the outlines below (drawn on the old 1280 x 1065 picture) are never shown */
        img: 'img/n99-stage.jpg',
        w: 1200, h: 1000,
        view: [0, 0, 1200, 1000],
        order: ['pod', 'mc', 'med', 'admin'],
        parts: {
          pod: [[118, 698], [438, 680], [438, 735], [716, 735], [716, 705], [870, 705], [1000, 740], [1000, 890], [118, 905]],
          mc: [[126, 330], [438, 300], [438, 680], [126, 698]],
          med: [[716, 616], [870, 616], [1000, 679], [1000, 740], [870, 705], [716, 705]],
          admin: [[716, 379], [870, 374], [1000, 517], [1000, 679], [870, 616], [716, 616]]
        },
        partName: { pod: 'Ground to 2nd floor', mc: '9MC 3rd to 9th', med: '99 Mall 3rd and 4th', admin: '99 Mall 5th to 9th' }
      },
      lines: [
        {
          id: 'commercial', name: 'Commercial', kind: 'Shops · F&B',
          parts: ['pod'],
          where: 'Ground to 2nd floor, both towers',
          pic: 'img/line-n99-commercial.jpg',
          facts: [
            { k: 'Ground floor', v: 'Food & beverage' },
            { k: 'First floor', v: 'Retail' },
            { k: 'Second floor', v: 'Food court' }
          ]
        },
        {
          id: 'clinics', name: 'Clinics', kind: 'Medical',
          parts: ['mc', 'med'],
          where: '9MC 3rd to 9th · 99 Mall 3rd and 4th',
          pic: 'img/line-n99-clinics.jpg',
          operator: '9MC operated by Healthy Care Medical Group',
          facts: [
            { k: '9MC tower', v: '3rd to 9th floor' },
            { k: '99 Mall tower', v: '3rd and 4th floor' },
            { k: '9MC', v: '30+ medical specialties' }
          ]
        },
        {
          id: 'admin', name: 'Administrative', kind: 'Offices',
          parts: ['admin'],
          where: '99 Mall 5th to 9th',
          pic: 'img/line-n99-admin.jpg',
          operator: 'Managed by InCommercial',
          facts: [
            { k: 'Floors', v: '5th to 9th, 99 Mall tower' }
          ]
        }
      ]
    },
    {
      id: 'east',
      /* build 12: the Arabic offer's words (his word, 9 Dec: the post or the PDF in Arabic) */
      ar: { place: 'القاهرة الجديدة', where: 'الياسمين', kind: 'مول ومركز طبي',
        facts: [['الإنشاء', 'أرضي سفلي + أرضي + 3 أدوار + جراج'], ['مساحة المشروع', '3,000 م²'], ['الوصول', '5 دقائق من مدينة الرحاب · 7 دقائق من شارع التسعين الجنوبي']],
        lines: { commercial: ['تجاري', 'East Hub Mall'], clinics: ['عيادات', 'مركز EMC الطبي'] } },
      lights: false,
      plans: 'cairo',
      /* his word, 9 Dec 2026 (the old offer app's rule, 5 Nov): maintenance 10% of the list price, one year before delivery (3 years) */
      maintenance: { pct: 10, month: 24 },
      name: 'East Hub · EMC',
      logo: 'img/east-logo.svg',
      place: 'New Cairo',
      where: 'El Yasmeen',
      kind: 'Mall and medical center',
      cardKind: 'Medical building',
      blurb: 'East Hub Mall below and the EMC medical center above, in one building in El Yasmeen.',
      cardFacts: [
        { k: 'Uses', v: 'Shops · clinics' },
        { k: 'Building', v: 'Lower ground + ground + 3' },
        { k: 'Spaces', v: 'From 20 m²' },
        { k: 'Access', v: '5 min from Rehab City' }
      ],
      card: 'img/east-card.jpg',
      offerPic: 'img/east-offer.jpg',
      ci: { ground: '#070B15', ink: '#ffffff', gold: '#A8D957' },
      facts: [
        { k: 'Structure', v: 'Lower ground + ground + 3 floors + parking' },
        { k: 'Project area', v: '3,000 m²' },
        { k: 'Access', v: '5 min from Rehab City · 7 min from South 90th St' }
      ],
      factsSource: 'Eliwah Group company profile (East Hub and EMC pages); East Hub Mall fact sheet p.8.',
      planStep: 'Choose a floor',
      stage: {
        img: 'img/east-stage.jpg',
        /* build 22 (his brief: the same image stays, never cropped or zoomed; corner logos removed by him in Nano): the whole render (was [100, 150, 1080, 560]) */
        w: 1120, h: 920,
        view: [0, 0, 1120, 920],
        order: ['cl', 'cr', 'ml', 'mr'],
        parts: {
          cl: [[130, 395], [300, 398], [478, 402], [478, 640], [300, 645], [160, 640], [130, 600]],
          cr: [[752, 395], [900, 392], [1092, 398], [1080, 575], [1070, 640], [752, 642]],
          ml: [[130, 250], [300, 262], [478, 282], [478, 402], [300, 398], [130, 395]],
          mr: [[752, 285], [900, 285], [1092, 290], [1092, 398], [900, 392], [752, 395]]
        },
        partName: { cl: 'Lower ground to 1st', cr: 'Lower ground to 1st', ml: '2nd and 3rd', mr: '2nd and 3rd' }
      },
      lines: [
        {
          id: 'commercial', name: 'Commercial', kind: 'East Hub Mall',
          parts: ['cl', 'cr'],
          where: 'Lower ground to 1st floor',
          pic: 'img/line-east-commercial.jpg',
          operator: 'Managed by HPM',
          facts: [
            { k: 'Lower ground', v: 'From 22 m²' },
            { k: 'Ground floor', v: 'From 23 m²' },
            { k: 'First floor', v: 'From 23 m²' }
          ]
        },
        {
          id: 'clinics', name: 'Clinics', kind: 'EMC medical center',
          parts: ['ml', 'mr'],
          where: '2nd and 3rd floor',
          pic: 'img/line-east-clinics.jpg',
          operator: 'Operated by Operator Healthcare Services',
          facts: [
            { k: 'Second floor', v: 'From 20 m²' },
            { k: 'Third floor', v: 'From 20 m²' }
          ]
        }
      ]
    },
    {
      id: 'key',
      /* build 12: the Arabic offer's words (his word, 9 Dec: the post or the PDF in Arabic) */
      ar: { place: 'العاصمة الإدارية الجديدة', where: 'MU23 · قطعة G13', kind: 'متعدد الاستخدامات',
        facts: [['الإنشاء', 'أرضي + 9 أدوار + 3 بدروم جراج'], ['مساحة المشروع', '2,833 م²'], ['الموقع', 'بين R2 وR3، القطعة الثانية من محور الأمل']],
        lines: { commercial: ['تجاري', 'محلات · مطاعم وكافيهات'], medical: ['طبي', 'عيادات'], admin: ['إداري', 'مكاتب'], apartments: ['شقق فندقية', 'سكني'] } },
      location: 'img/loc-capital.jpg',
      plans: 'capital',
      /* his word, 12 Dec 2026: "the maintenance for key and circle and like any other project is 10% and the delivery
         for key and circle is 3 years and the maintenance is paid 1 year before delivery" */
      maintenance: { pct: 10, month: 24 },
      name: 'Key Mall',
      /* Key Mall OPENED 21 Dec 2026 (his word): all 51 listed units outlined (26 + 11 + 9 corrected by him, 5 of mine he marked right). */
      logo: 'img/key-logo.svg',
      place: 'New Capital',
      where: 'MU23 · Plot G13',
      kind: 'Mixed-use',
      cardKind: 'Mixed-use',
      blurb: 'Shops, clinics, offices and serviced apartments in one building on plot G13.',
      card: 'img/key-card.jpg',
      ci: { ground: '#070B15', ink: '#ffffff', gold: '#A8D957' },
      facts: [
        { k: 'Structure', v: 'Ground + 9 floors + 3 parking levels' },
        { k: 'Project area', v: '2,833 m²' },
        { k: 'Location', v: 'Between R2 and R3, 2nd plot from Al Amal Axis' }
      ],
      factsSource: 'Eliwah Group company profile (Key Mall pages).',
      planStep: 'Choose a floor',
      stage: {
        img: 'img/key-stage.jpg',
        w: 1140, h: 1152,
        view: [90, 40, 960, 940],
        order: ['com', 'med', 'admin', 'apts'],
        /* build 8 (22 Nov 2026): MEASURED floor lines, not placed by eye: tower slabs by row brightness, the curved
           middle by its bright slab edges fitted as arcs and matched to the tower floors (scripts/make-key-tracer.js
           opens them in the curves tracer for a hand correction) */
        parts: {
          com: [[152, 612], [268, 608], [326, 612], [416, 607], [420, 614], [436, 614], [452, 614], [468, 613], [484, 613], [500, 613], [516, 612], [532, 612], [548, 612], [564, 612], [580, 612], [596, 612], [612, 612], [628, 612], [644, 612], [660, 613], [676, 613], [692, 613], [708, 614], [724, 614], [732, 614], [736, 606], [812, 612], [876, 611], [988, 611], [988, 935], [152, 945]],
          med: [[152, 531], [268, 526], [326, 530], [416, 533], [420, 561], [436, 561], [452, 562], [468, 562], [484, 563], [500, 563], [516, 564], [532, 564], [548, 564], [564, 564], [580, 564], [596, 564], [612, 564], [628, 564], [644, 563], [660, 563], [676, 563], [692, 562], [708, 562], [724, 561], [732, 561], [736, 530], [812, 530], [876, 533], [988, 529], [988, 611], [876, 611], [812, 612], [736, 606], [732, 614], [724, 614], [708, 614], [692, 613], [676, 613], [660, 613], [644, 612], [628, 612], [612, 612], [596, 612], [580, 612], [564, 612], [548, 612], [532, 612], [516, 612], [500, 613], [484, 613], [468, 613], [452, 614], [436, 614], [420, 614], [416, 607], [326, 612], [268, 608], [152, 612]],
          admin: [[152, 202], [268, 205], [326, 209], [416, 211], [420, 344], [436, 350], [452, 354], [468, 358], [484, 362], [500, 365], [516, 367], [532, 369], [548, 371], [564, 371], [580, 371], [596, 371], [612, 370], [628, 369], [644, 367], [660, 364], [676, 361], [692, 357], [708, 353], [724, 348], [732, 346], [736, 215], [812, 206], [876, 216], [988, 204], [988, 529], [876, 533], [812, 530], [736, 530], [732, 561], [724, 561], [708, 562], [692, 562], [676, 563], [660, 563], [644, 563], [628, 564], [612, 564], [596, 564], [580, 564], [564, 564], [548, 564], [532, 564], [516, 564], [500, 563], [484, 563], [468, 562], [452, 562], [436, 561], [420, 561], [416, 533], [326, 530], [268, 526], [152, 531]],
          apts: [[152, 124], [268, 129], [326, 130], [416, 130], [420, 296], [436, 302], [452, 306], [468, 310], [484, 314], [500, 317], [516, 319], [532, 321], [548, 322], [564, 323], [580, 323], [596, 323], [612, 322], [628, 321], [644, 319], [660, 316], [676, 313], [692, 309], [708, 305], [724, 300], [732, 298], [736, 132], [812, 129], [876, 139], [988, 123], [988, 204], [876, 216], [812, 206], [736, 215], [732, 346], [724, 348], [708, 353], [692, 357], [676, 361], [660, 364], [644, 367], [628, 369], [612, 370], [596, 371], [580, 371], [564, 371], [548, 371], [532, 369], [516, 367], [500, 365], [484, 362], [468, 358], [452, 354], [436, 350], [420, 344], [416, 211], [326, 209], [268, 205], [152, 202]],
        },
        /* build 8: each card has its own lit picture = this picture in the evening, with ONLY the light of a Nano Banana
           render added inside the part (scripts/ai-light.js); the AI picture itself is never shown */
        lit: { com: 'img/key-ai-com.jpg', med: 'img/key-ai-med.jpg', admin: 'img/key-ai-admin.jpg', apts: 'img/key-ai-apts.jpg' },
        /* his choice (22 Nov): a card shows HIS Nano Banana picture as it is, whole (lined up on this frame). Admin is his
           5th-7th picture + the 8th floor from his top-two picture (scripts/ai-merge-floor.js: the seam is found on the slab) */
        whole: ['com', 'med', 'admin', 'apts'],
        partName: { com: 'Ground to 3rd floor', med: '4th floor', admin: '5th to 8th floor', apts: '9th floor' }
      },
      lines: [
        {
          id: 'commercial', name: 'Commercial', kind: 'Shops · F&B',
          parts: ['com'],
          pic: 'img/line-key-commercial.jpg',
          operator: 'Managed by HPM',
          facts: [
            { k: 'Ground floor', v: 'Food & beverage' },
            { k: 'First floor', v: 'Retail' },
            { k: '2nd and 3rd', v: 'Food court' }
          ]
        },
        {
          id: 'medical', name: 'Medical', kind: 'Clinics',
          parts: ['med'],
          pic: 'img/line-key-medical.jpg',
          facts: [
            { k: 'Floor', v: '4th' }
          ]
        },
        {
          id: 'admin', name: 'Administrative', kind: 'Offices',
          parts: ['admin'],
          pic: 'img/line-key-admin.jpg',
          facts: [
            { k: 'Floors', v: '5th to 8th' },
            { k: 'Facilities', v: 'Meeting rooms · printing center' }
          ]
        },
        {
          id: 'apartments', name: 'Service apartments', kind: 'Residential',
          parts: ['apts'],
          pic: 'img/line-key-apartments.jpg',
          facts: [
            { k: 'Floor', v: '9th' },
            { k: 'Services', v: 'Housekeeping' }
          ]
        }
      ]
    },
    {
      id: 'circle',
      /* build 12: the Arabic offer's words (his word, 9 Dec: the post or the PDF in Arabic) */
      ar: { place: 'العاصمة الإدارية الجديدة', where: 'MU23 · قطعة H4', kind: 'متعدد الاستخدامات',
        facts: [['الإنشاء', 'أرضي + 9 أدوار + 3 بدروم جراج'], ['مساحة المشروع', '2,936 م²'], ['الإطلالة', 'على البرج الأيقوني، من الدور الرابع فأعلى']],
        lines: { commercial: ['تجاري', 'محلات · مطاعم وكافيهات'], medical: ['طبي', 'عيادات'], admin: ['إداري', 'مكاتب'] } },
      location: 'img/loc-capital.jpg',
      plans: 'capital',
      /* his word, 12 Dec 2026: 10% maintenance, delivery in 3 years, paid 1 year before delivery */
      maintenance: { pct: 10, month: 24 },
      name: 'Circle Mall',
      logo: 'img/circle-logo.svg',
      place: 'New Capital',
      where: 'MU23 · Plot H4',
      kind: 'Mixed-use',
      cardKind: 'Mixed-use',
      blurb: 'Shops, clinics and offices in one round tower, looking onto the Iconic Tower from the 4th floor up.',
      cardFacts: [
        { k: 'Uses', v: 'Shops · clinics · offices' },
        { k: 'Building', v: 'Ground + 9 floors' },
        { k: 'Spaces', v: 'From 13 m²' },
        { k: 'Project area', v: '2,936 m²' }
      ],
      card: 'img/circle-card.jpg',
      offerPic: 'img/circle-offer.jpg',
      ci: { ground: '#070B15', ink: '#ffffff', gold: '#A8D957' },
      facts: [
        { k: 'Structure', v: 'Ground + 9 floors + 3 parking levels' },
        { k: 'Project area', v: '2,936 m²' },
        { k: 'View', v: 'The Iconic Tower, from the 4th floor up' }
      ],
      factsSource: 'Eliwah Group company profile (Circle Mall pages); Circle Mall fact sheet p.7.',
      planStep: 'Choose a floor',
      stage: {
        img: 'img/circle-stage.jpg',
        w: 1080, h: 1080,
        /* build 22 (his brief): the whole render, not zoomed in (was [110, 218, 880, 800]) */
        view: [0, 0, 1080, 1080],
        order: ['com', 'med', 'admin'],
        /* build 8 (22 Nov 2026): traced by Muhanad in the curves tracer (scripts/make-key-tracer.js circle):
           Commercial = the stone base, Medical = the first glass floor of the drum, Administrative = the drum above */
        parts: {
          com: [[154, 730], [155, 727], [156, 724], [158, 722], [161, 719], [163, 716], [167, 713], [171, 710], [175, 707], [180, 704], [186, 701], [192, 698], [196, 696], [201, 694], [205, 692], [210, 691], [214, 689], [219, 688], [223, 687], [228, 685], [242, 682], [256, 679], [270, 675], [285, 672], [299, 670], [313, 667], [327, 665], [342, 662], [356, 660], [371, 658], [385, 657], [399, 655], [414, 654], [428, 653], [443, 651], [457, 651], [472, 650], [487, 649], [501, 649], [516, 649], [530, 649], [545, 649], [560, 649], [575, 650], [580, 649], [585, 649], [591, 649], [596, 649], [601, 649], [607, 649], [612, 649], [617, 649], [622, 650], [627, 650], [632, 650], [637, 650], [642, 650], [647, 650], [652, 651], [657, 651], [662, 651], [667, 651], [672, 652], [677, 652], [683, 652], [689, 653], [694, 653], [700, 654], [706, 654], [711, 655], [717, 655], [722, 656], [728, 656], [733, 657], [739, 657], [744, 658], [749, 659], [755, 659], [760, 660], [765, 661], [771, 661], [776, 662], [781, 663], [787, 664], [792, 665], [797, 665], [802, 666], [809, 667], [817, 668], [824, 670], [831, 671], [837, 672], [844, 674], [851, 675], [858, 677], [864, 679], [871, 680], [877, 682], [884, 684], [890, 686], [896, 688], [902, 691], [908, 693], [914, 695], [920, 698], [926, 700], [932, 703], [940, 709], [946, 714], [948, 719], [949, 724], [950, 729], [951, 734], [952, 739], [953, 744], [954, 749], [955, 754], [955, 758], [955, 763], [956, 768], [956, 788], [956, 812], [956, 834], [956, 860], [956, 883], [956, 1011], [922, 1011], [889, 1012], [855, 1013], [822, 1014], [788, 1014], [755, 1015], [722, 1015], [688, 1016], [655, 1016], [621, 1017], [588, 1017], [555, 1017], [521, 1017], [488, 1017], [454, 1018], [421, 1018], [388, 1018], [354, 1018], [321, 1018], [288, 1017], [254, 1017], [221, 1017], [188, 1017], [184, 1014], [180, 1012], [176, 1009], [172, 1006], [168, 1002], [165, 999], [161, 995], [158, 991], [154, 987]],
          med: [[602, 575], [583, 575], [565, 575], [546, 575], [528, 576], [509, 577], [491, 578], [473, 579], [454, 581], [436, 584], [418, 586], [400, 589], [382, 592], [364, 596], [346, 600], [328, 605], [310, 609], [292, 614], [274, 620], [256, 625], [238, 632], [221, 638], [203, 645], [185, 652], [171, 662], [171, 710], [188, 704], [204, 698], [221, 692], [238, 687], [255, 682], [272, 678], [290, 673], [307, 670], [325, 666], [342, 663], [360, 660], [378, 657], [396, 655], [414, 653], [432, 651], [451, 649], [469, 648], [488, 647], [506, 647], [525, 647], [544, 647], [563, 647], [582, 648], [601, 649], [616, 648], [631, 649], [646, 649], [661, 649], [676, 651], [691, 651], [706, 652], [720, 653], [735, 655], [750, 657], [765, 659], [779, 660], [794, 663], [808, 666], [823, 668], [838, 672], [852, 675], [867, 679], [881, 683], [896, 688], [910, 693], [924, 699], [939, 704], [952, 715], [954, 668], [927, 655], [913, 649], [900, 644], [886, 638], [872, 633], [857, 628], [843, 623], [829, 618], [814, 614], [800, 610], [785, 606], [771, 602], [756, 599], [741, 595], [726, 592], [711, 589], [695, 587], [680, 584], [665, 582], [649, 580], [633, 578], [618, 577]],
          admin: [[171, 662], [172, 464], [173, 465], [174, 465], [175, 463], [175, 459], [176, 454], [176, 443], [185, 445], [185, 424], [200, 426], [200, 406], [201, 403], [203, 402], [206, 402], [210, 403], [215, 406], [214, 380], [215, 373], [216, 367], [218, 361], [220, 355], [222, 349], [225, 343], [228, 338], [232, 332], [236, 327], [240, 321], [245, 316], [250, 311], [256, 306], [262, 301], [268, 297], [275, 292], [282, 288], [290, 283], [298, 279], [306, 275], [315, 271], [324, 267], [334, 264], [344, 260], [356, 256], [368, 252], [380, 249], [391, 245], [403, 242], [415, 239], [427, 236], [439, 234], [451, 232], [464, 230], [476, 228], [488, 226], [500, 225], [512, 224], [525, 223], [537, 223], [549, 222], [562, 222], [574, 222], [587, 222], [599, 223], [612, 224], [624, 225], [637, 226], [644, 227], [652, 228], [660, 229], [667, 230], [675, 231], [683, 233], [690, 234], [698, 236], [705, 238], [713, 240], [720, 242], [727, 244], [735, 247], [742, 249], [749, 252], [757, 255], [764, 258], [771, 261], [778, 264], [786, 267], [793, 271], [800, 274], [807, 278], [814, 282], [819, 284], [823, 287], [828, 289], [832, 292], [836, 295], [840, 297], [844, 300], [848, 303], [851, 307], [855, 310], [858, 313], [862, 317], [865, 320], [868, 324], [871, 327], [874, 331], [876, 335], [879, 339], [881, 343], [884, 347], [886, 352], [888, 356], [888, 389], [910, 383], [910, 408], [930, 403], [930, 426], [945, 424], [946, 445], [952, 445], [952, 464], [953, 465], [954, 466], [954, 469], [955, 473], [955, 478], [954, 484], [951, 661], [944, 659], [938, 657], [932, 656], [927, 654], [923, 653], [919, 651], [916, 650], [913, 649], [906, 646], [898, 643], [891, 640], [883, 637], [875, 634], [867, 632], [859, 629], [851, 626], [843, 623], [835, 621], [826, 618], [818, 616], [809, 613], [801, 611], [792, 608], [783, 606], [775, 604], [766, 602], [757, 599], [748, 597], [738, 595], [729, 593], [720, 591], [711, 589], [703, 588], [696, 587], [689, 585], [682, 584], [675, 583], [668, 582], [661, 581], [654, 580], [647, 579], [640, 579], [633, 578], [626, 577], [619, 577], [612, 576], [606, 576], [599, 575], [592, 575], [585, 575], [579, 575], [572, 575], [566, 575], [559, 575], [553, 575], [546, 575], [527, 576], [509, 577], [491, 579], [473, 580], [455, 582], [437, 584], [420, 587], [403, 589], [387, 592], [371, 595], [355, 598], [339, 602], [323, 606], [308, 610], [293, 614], [279, 618], [264, 623], [250, 628], [236, 633], [223, 638], [209, 644], [197, 649], [184, 656]],
        },
        partName: { com: 'Ground to 3rd floor', med: '4th floor', admin: '5th to 9th floor' }
      },
      lines: [
        {
          id: 'commercial', name: 'Commercial', kind: 'Shops · F&B',
          parts: ['com'],
          pic: 'img/line-circle-commercial.jpg',
          operator: 'Managed by HPM',
          facts: [
            { k: 'Ground floor', v: 'From 14 m²' },
            { k: 'First floor', v: 'From 13 m²' },
            { k: '2nd and 3rd', v: 'From 21 m² · shared from 10 m²' }
          ]
        },
        {
          id: 'medical', name: 'Medical', kind: 'Clinics',
          parts: ['med'],
          pic: 'img/line-circle-medical.jpg',
          facts: [
            { k: 'Floor', v: '4th' },
            { k: 'Spaces', v: 'From 14 m² · shared from 9 m²' }
          ]
        },
        {
          id: 'admin', name: 'Administrative', kind: 'Offices',
          parts: ['admin'],
          pic: 'img/line-circle-admin.jpg',
          facts: [
            { k: 'Floors', v: '5th to 9th' },
            { k: 'Typical floor', v: 'From 25 m² · shared from 10 m²' }
          ]
        }
      ]
    },
    {
      /* build 40 (his word, 23 Dec 2026: "add a card in the eliwah sales app for blue sky and it should be in black and white mention
         coming soon like we had key mall previously"): shown, never opened (soon). The render is Eliwah's own, whole, from the project
         profile p.4 (1600 x 1032, no logos on it); the logo is the one on Eliwah's Blue Sky fact sheet. */
      id: 'sky',
      first: true,   /* build 41, his word (23 Dec 2026): "push blue sky to be the first card" */
      soon: true,
      name: 'Blue Sky Mall',
      logo: 'img/sky-logo.svg',
      place: 'New Capital',
      where: 'MU23 · Plot G4',
      kind: 'Mixed-use',
      cardKind: 'Mixed-use',
      blurb: 'Shops, clinics, offices and hotel apartments in one building.',
      card: 'img/sky-card.jpg',
      ci: { ground: '#070B15', ink: '#ffffff', gold: '#A8D957' },
      facts: [
        { k: 'Structure', v: 'Ground + 9 floors + 3 parking levels' },
        { k: 'Project area', v: '3,366 m²' },
        { k: 'Location', v: 'Between R2 and R3, 2nd plot from Al Amal Axis' }
      ],
      factsSource: 'Eliwah Drive, Blue Sky Mall / Script / Blue sky MALL.docx; fact sheet (17 pages) for the unit types.',
      lines: []
    }
  ]
};
