/* Branded A4-landscape PDF offer.
 *
 * Layout mirrors the Ion and Butterfly generators: cover, project, plan with the
 * chosen room highlighted, unit summary, full payment schedule, terms.
 */

const PW = 297, PH = 210;                 // A4 landscape, mm
const M = 16;                             // page margin
const BRAND = [18, 168, 203];
const BRAND_DARK = [11, 126, 153];
const INK = [16, 34, 43];
const MUTED = [91, 114, 128];
const LINE = [219, 230, 236];

function imageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${src}`));
    img.src = src;
  });
}

/**
 * Load an image ready for jsPDF.
 *
 * Preferred path: read the file and hand jsPDF a data: URL. jsPDF embeds those
 * JPEG bytes as-is, so the plan stays sharp and the PDF stays small. Passing an
 * <img> element instead sends jsPDF through its canvas path, which re-encodes
 * the whole 4382px render and bloats the file.
 *
 * fetch() is blocked on file:// though, so if someone opens index.html by
 * double-clicking it we fall back to the element and accept the larger output.
 *
 * @returns {Promise<{data: string|HTMLImageElement, format: string, width: number, height: number}>}
 */
async function loadImage(src) {
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(new Error('could not read blob'));
      fr.readAsDataURL(blob);
    });
    const el = await imageElement(dataUrl);
    return { data: dataUrl, format: imageFormat(src, blob.type), width: el.width, height: el.height };
  } catch {
    const el = await imageElement(src);
    return { data: el, format: imageFormat(src), width: el.width, height: el.height };
  }
}

/**
 * Which format to tell jsPDF an image is.
 *
 * It matters: jsPDF takes the format as an argument and does not sniff the
 * bytes, so labelling the logo PNG as 'JPEG' produces a corrupt page rather
 * than an error. The logo has to be a PNG because it is the only format here
 * that carries an alpha channel, and the logo has to be transparent to sit on
 * the header bar.
 */
function imageFormat(src, mime) {
  if (mime && /png/i.test(mime)) return 'PNG';
  if (/\.png(\?|#|$)/i.test(String(src))) return 'PNG';
  return 'JPEG';
}

/** Cover-fit an image into a box, cropping the overflow like CSS object-fit:cover. */
function coverRect(img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale, dh = img.height * scale;
  return { x: x - (dw - w) / 2, y: y - (dh - h) / 2, w: dw, h: dh };
}

/** Contain-fit — the whole image visible, centred. */
function containRect(img, x, y, w, h) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale, dh = img.height * scale;
  return { x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh };
}

const setFill = (doc, c) => doc.setFillColor(c[0], c[1], c[2]);
const setDraw = (doc, c) => doc.setDrawColor(c[0], c[1], c[2]);
const setText = (doc, c) => doc.setTextColor(c[0], c[1], c[2]);

/* The Eliwah lockup, loaded once per document and reused on every page.
 *
 * header() is called seven times and is synchronous, so the image has to be in
 * hand before the first page is drawn; buildOfferPDF fills these in. Kept as
 * module state rather than threaded through every call because this file
 * already reads the active project from the CONFIG global in the same way.
 *
 * Two inks: white for the teal header bar, dark for the cover's white band. */
let LOGO_DARK = null;    // full lockup, brand ink on transparent
let MARK = null;         // monogram only, white on transparent

/* Aspect ratios reported by scripts/make-brand.js. They come from the measured
 * artwork, so re-run that script if the source logo is ever replaced. */
const LOCKUP_ASPECT = 1.758;
const MARK_ASPECT = 0.783;

/** Place transparent artwork at a given height, returning the width it took. */
function drawArt(doc, art, aspect, x, y, h) {
  if (!art) return 0;
  const w = h * aspect;
  doc.addImage(art.data, art.format, x, y, w, h, undefined, 'FAST');
  return w;
}

function header(doc, title, sub) {
  setFill(doc, BRAND_DARK);
  doc.rect(0, 0, PW, 20, 'F');

  /* The monogram as artwork, "ELIWAH GROUP" as type. The full lockup's wordmark
   * is only about 2mm tall inside a 20mm bar, which renders as grey mush —
   * vector type at that size stays crisp. */
  setText(doc, [255, 255, 255]);
  if (MARK) {
    const w = drawArt(doc, MARK, MARK_ASPECT, M, 5.2, 9.6);
    doc.setFont('helvetica', 'normal').setFontSize(8);
    doc.text('ELIWAH GROUP', M + w + 3.5, 12.6);
  } else {
    // Never leave the header blank if the artwork is missing.
    doc.setFont('helvetica', 'bold').setFontSize(11);
    doc.text('EG', M, 12.5);
    doc.setFont('helvetica', 'normal').setFontSize(8);
    doc.text('ELIWAH GROUP', M + 9, 12.5);
  }

  doc.setFont('helvetica', 'bold').setFontSize(11);
  doc.text(title, PW / 2, 12.5, { align: 'center' });
  if (sub) {
    doc.setFont('helvetica', 'normal').setFontSize(8.5);
    doc.text(sub, PW - M, 12.5, { align: 'right' });
  }
}

function footer(doc, unit, page) {
  setDraw(doc, LINE);
  doc.setLineWidth(0.2);
  doc.line(M, PH - 12, PW - M, PH - 12);
  doc.setFont('helvetica', 'normal').setFontSize(7.5);
  setText(doc, MUTED);
  doc.text(`${CONFIG.name} · ${CONFIG.location} · ${unit.combined ? 'Units' : 'Unit'} ${unit.code}`, M, PH - 7.5);
  doc.text('This offer is indicative and subject to availability at the time of contract.', PW / 2, PH - 7.5, { align: 'center' });
  doc.text(String(page), PW - M, PH - 7.5, { align: 'right' });
}

function sectionTitle(doc, text, y) {
  doc.setFont('helvetica', 'bold').setFontSize(15);
  setText(doc, INK);
  doc.text(text, M, y);
  setFill(doc, BRAND);
  doc.rect(M, y + 2.5, 22, 1.1, 'F');
  return y + 12;
}

/**
 * The name the sales team asked for: "EMC - 22m clinic offer Third Floor.pdf".
 *
 * It describes what the customer is looking at rather than identifying the
 * unit, which is deliberate — it is the name that shows up in a WhatsApp chat.
 * Two clinics of the same size on the same floor therefore produce the same
 * name; the browser appends "(1)" on download, and in a chat the unit code is
 * on the cover anyway.
 */
function offerFilename(unit, floor) {
  /* Combined offers say so in the name — "36m 2-clinic offer" — because the
   * total area alone would read as one unusually large clinic. */
  const what = unit.combined ? `${unit.area}m ${unit.count}-clinic` : `${unit.area}m clinic`;
  const name = `${CONFIG.name} - ${what} offer ${floor.label}.pdf`;
  return name.replace(/[\\/:*?"<>|]/g, '-');
}

/** Draw a polygon given reference-space points and an image placement rect. */
function drawPolygon(doc, pts, rect, style) {
  const P = PLANS[CONFIG.planKey];
  const sx = rect.w / P.refW, sy = rect.h / P.refH;
  const p = pts.map(([x, y]) => [rect.x + x * sx, rect.y + y * sy]);
  const deltas = p.slice(1).map(([x, y], i) => [x - p[i][0], y - p[i][1]]);
  doc.lines(deltas, p[0][0], p[0][1], [1, 1], style, true);
}

/**
 * @param {Object|Array} selection one sheet unit, several to be sold together,
 *   or an already-combined offer from combineUnits()
 */
async function buildOfferPDF(selection, plan, floor, contractDate = new Date()) {
  /* Normalise to one unit-shaped object so the whole document below is written
   * once. Accepting all three shapes keeps every existing caller — deep links,
   * the tests, the share path — working untouched. */
  const unit = !selection ? null
    : Array.isArray(selection) ? combineUnits(selection)
      : selection.units ? selection
        : combineUnits([selection]);

  /* Last line of defence. The UI already refuses to select anything that isn't
   * available, but an offer is the document a customer acts on, so the export
   * refuses too rather than trusting the caller. On a combined offer the
   * refusal names the clinic at fault, not the whole selection. */
  if (!unit || unit.state !== 'available') {
    const bad = (unit && unit.blocker) || unit;
    throw new Error(bad && bad.heldReason
      ? `${bad.code} is on hold and cannot be offered — ${bad.heldReason}`
      : `${bad ? bad.code : 'This unit'} is not available, so no offer can be generated.`);
  }
  if (!plan) throw new Error('No payment plan selected.');

  /* jsPDF is loaded deferred, after the app's own scripts, so that a cold visit
   * is not held up by 420KB nobody needs yet. It is in hand long before anyone
   * has picked a project — but say so plainly rather than throwing a
   * destructuring error if an offer is somehow asked for first. */
  if (!window.jspdf) {
    throw new Error('The PDF library is still loading — try again in a moment.');
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const { rows, summary } = buildSchedule(unit, plan, contractDate);
  const today = contractDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  let page = 1;

  /* Load the brand marks before any page is drawn — header() is synchronous.
   * A missing file is not fatal: each drawing site falls back to type. */
  MARK = await loadImage('assets/logo-mark.png').catch((err) => {
    console.warn('brand mark:', err.message);
    return null;
  });
  LOGO_DARK = await loadImage('assets/logo-eliwah-dark.png').catch(() => null);

  /* ---------- 1. cover ---------- */
  try {
    const hero = await loadImage(CONFIG.heroImage);
    const r = coverRect(hero, 0, 0, PW, PH * 0.62);
    doc.addImage(hero.data, hero.format, r.x, r.y, r.w, r.h, undefined, 'FAST');
  } catch (err) { console.warn('cover image:', err.message); }

  setFill(doc, [255, 255, 255]);
  doc.rect(0, PH * 0.62, PW, PH * 0.38, 'F');
  // Dark lockup, top-right of the white band. It cannot go over the render:
  // the top of both heroes is bright sky, where a white logo disappears.
  drawArt(doc, LOGO_DARK, LOCKUP_ASPECT, PW - M - 15 * LOCKUP_ASPECT, PH * 0.62 + 8, 15);
  doc.setFont('helvetica', 'bold').setFontSize(34);
  setText(doc, INK);
  doc.text(CONFIG.name, M, PH * 0.62 + 20);
  doc.setFont('helvetica', 'normal').setFontSize(12);
  setText(doc, MUTED);
  doc.text(`${CONFIG.subtitle}  ·  ${CONFIG.location}`, M, PH * 0.62 + 29);
  setFill(doc, BRAND);
  doc.rect(M, PH * 0.62 + 34, 40, 1.2, 'F');

  doc.setFont('helvetica', 'bold').setFontSize(13);
  setText(doc, BRAND_DARK);
  const coverLine = unit.combined
    ? `Offer for Units ${unit.code}  ·  Clinics ${listAnd(unit.clinics)} combined  ·  ${floor.label}`
    : `Offer for Unit ${unit.code}  ·  Clinic ${unit.clinic}  ·  ${floor.label}`;
  /* Several codes can outrun the page. Step the size down until it fits rather
   * than letting the line run off the cover or over the tagline. */
  const coverMax = PW - 2 * M;
  for (let size = 13; size >= 8; size--) {
    doc.setFontSize(size);
    if (doc.getTextWidth(coverLine) <= coverMax) break;
  }
  doc.text(coverLine, M, PH * 0.62 + 48);
  doc.setFont('helvetica', 'normal').setFontSize(9.5);
  setText(doc, MUTED);
  doc.text(`Prepared ${today}`, M, PH * 0.62 + 56);
  if (CONFIG.tagline) doc.text(CONFIG.tagline, PW - M, PH * 0.62 + 56, { align: 'right' });

  /* ---------- 2. the project ---------- */
  const story = CONFIG.story || {};
  doc.addPage(); page++;
  header(doc, 'The Project', CONFIG.location);
  let y = sectionTitle(doc, story.title || CONFIG.subtitle, 34);
  const hasRenders = (story.renders || []).length > 0;
  // Text runs full width when there is no render column to sit beside.
  const textW = hasRenders ? 150 : PW - 2 * M;
  doc.setFont('helvetica', 'normal').setFontSize(10);
  setText(doc, INK);
  const storyLines = doc.splitTextToSize(story.text || '', textW);
  doc.text(storyLines, M, y);

  y += Math.max(34, storyLines.length * 5 + 10);
  if ((story.advantages || []).length) {
    doc.setFont('helvetica', 'bold').setFontSize(10.5);
    setText(doc, BRAND_DARK);
    doc.text('Key advantages', M, y);
    y += 7;
    doc.setFont('helvetica', 'normal').setFontSize(9.5);
    setText(doc, INK);
    story.advantages.forEach((a, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      setFill(doc, BRAND);
      doc.circle(M + 1.4 + col * 76, y + row * 8 - 1.2, 1, 'F');
      doc.text(a, M + 5 + col * 76, y + row * 8);
    });
  }

  // Renders stacked down the right column rather than repeating the cover.
  const RENDER_BOXES = [{ y: 34, h: 62 }, { y: 100, h: 52 }];
  for (const [i, src] of (story.renders || []).entries()) {
    const slot = RENDER_BOXES[i];
    if (!slot) break;
    try {
      const img = await loadImage(src);
      const box = { x: PW - M - 105, y: slot.y, w: 105, h: slot.h };
      const r = coverRect(img, box.x, box.y, box.w, box.h);
      // Clip to the box so cover-cropping doesn't spill over the page.
      doc.saveGraphicsState();
      doc.rect(box.x, box.y, box.w, box.h, null);
      doc.clip(); doc.discardPath();
      doc.addImage(img.data, img.format, r.x, r.y, r.w, r.h, undefined, 'FAST');
      doc.restoreGraphicsState();
      setDraw(doc, LINE); doc.setLineWidth(0.3);
      doc.rect(box.x, box.y, box.w, box.h);
    } catch (err) { console.warn('project image:', err.message); }
  }
  footer(doc, unit, page);

  /* ---------- 3. location ---------- */
  const place = CONFIG.place || {};
  doc.addPage(); page++;
  header(doc, 'Location', CONFIG.location);
  y = sectionTitle(doc, place.heading || CONFIG.location, 34);

  // An optional paragraph above the map, where the project supplies one.
  if (place.text) {
    doc.setFont('helvetica', 'normal').setFontSize(9.5);
    setText(doc, INK);
    const lines = doc.splitTextToSize(place.text, PW - 2 * M);
    doc.text(lines, M, y);
    y += lines.length * 5 + 4;
  }

  try {
    if (!place.map) throw new Error('no map configured for this project');
    const map = await loadImage(place.map);
    const r = containRect(map, M, y - 2, PW - 2 * M, PH - y - 30);
    doc.addImage(map.data, map.format, r.x, r.y, r.w, r.h, undefined, 'FAST');
    if (place.note) {
      doc.setFont('helvetica', 'normal').setFontSize(9);
      setText(doc, MUTED);
      doc.text(place.note, PW / 2, r.y + r.h + 8, { align: 'center' });
    }
  } catch (err) {
    console.warn('map image:', err.message);
    doc.setFont('helvetica', 'normal').setFontSize(10);
    setText(doc, MUTED);
    doc.text('Location map unavailable.', M, y + 10);
  }
  footer(doc, unit, page);

  /* ---------- 4. floor plan ---------- */
  doc.addPage(); page++;
  header(doc, floor.label, `${floor.use} floor`);
  y = sectionTitle(doc, unit.combined
    ? `Clinics ${listAnd(unit.clinics)} on the ${floor.label.toLowerCase()}`
    : `Clinic ${unit.clinic} on the ${floor.label.toLowerCase()}`, 34);
  try {
    const planImg = await loadImage(CONFIG.planPrint);
    const r = containRect(planImg, M, y - 4, PW - 2 * M, PH - y - 18);
    doc.addImage(planImg.data, planImg.format, r.x, r.y, r.w, r.h, undefined, 'FAST');

    const P = PLANS[CONFIG.planKey];

    /* One drawing serves several identical floors, so the floor name printed on
     * it is only right for one of them. Cover it and print the floor this offer
     * is actually for — otherwise a second-floor clinic ships on a sheet of
     * paper that says third. */
    if (P.floorLabel) {
      const L = P.floorLabel;
      const box = {
        x: r.x + (L.x / P.refW) * r.w, y: r.y + (L.y / P.refH) * r.h,
        w: (L.w / P.refW) * r.w, h: (L.h / P.refH) * r.h,
      };
      setFill(doc, L.fill || [255, 255, 255]);
      doc.rect(box.x, box.y, box.w, box.h, 'F');
      setText(doc, [70, 70, 70]);
      doc.setFont('helvetica', 'normal').setFontSize(11);
      doc.text('MEDICAL FLOOR', box.x + box.w / 2, box.y + box.h * 0.42, { align: 'center' });
      doc.setFontSize(15);
      doc.text(floorOrdinal(floor.key), box.x + box.w / 2, box.y + box.h * 0.85, { align: 'center' });
    }

    /* Mark every clinic in the offer, matching the on-screen plan.
     *
     * Outlines when the geometry has been verified against the drawing,
     * otherwise pins. A shaded room shows a customer that two clinics adjoin,
     * which is the whole point of a combined offer and something a pair of dots
     * cannot convey — but a highlight a few pixels off a wall reads as sloppy,
     * so it is used only where `outlines` says the tracing is trustworthy.
     *
     * No text labels: the drawing already prints "CLINIC n" in each room and
     * the page heading names them, so captions would sit on top of both. */
    for (const n of unit.clinics) {
      const room = P.outlines && P.polygons && P.polygons[n];
      if (room) {
        setFill(doc, BRAND);
        setDraw(doc, BRAND_DARK);
        doc.setLineWidth(0.6);
        doc.saveGraphicsState();
        // Let the drawing read through the fill; the outline stays solid.
        doc.setGState(new doc.GState({ opacity: 0.32 }));
        drawPolygon(doc, room, r, 'F');
        doc.restoreGraphicsState();
        drawPolygon(doc, room, r, 'S');
      } else {
        const pin = P.pins[n];
        if (!pin) continue;
        const px = r.x + (pin.x / P.refW) * r.w;
        const py = r.y + (pin.y / P.refH) * r.h;
        setFill(doc, [255, 255, 255]);
        doc.circle(px, py, 3.9, 'F');        // white ring for contrast
        setFill(doc, BRAND);
        doc.circle(px, py, 3.1, 'F');
      }
    }
  } catch (err) {
    console.warn('plan image:', err.message);
    doc.setFont('helvetica', 'normal').setFontSize(10);
    setText(doc, MUTED);
    doc.text('Floor plan unavailable.', M, y + 10);
  }
  footer(doc, unit, page);

  /* ---------- 5. the unit ---------- */
  doc.addPage(); page++;
  header(doc, unit.combined ? 'Your Units' : 'Your Unit',
    `${unit.combined ? 'Units' : 'Unit'} ${unit.code}`);
  y = sectionTitle(doc, unit.combined ? 'Unit details — sold together' : 'Unit details', 34);

  const FACT_W = 118;
  let factsBottom;                          // where the left-hand block ends
  if (unit.combined) {
    /* A breakdown rather than one merged row. The customer is buying two
     * clinics at two prices and will check both against what they were quoted;
     * showing only the total invites the question the offer should answer. */
    const cols = [
      { w: 24, label: 'Unit' },
      { w: 16, label: 'Clinic' },
      { w: 18, label: 'Area', num: true },
      { w: 26, label: `${CONFIG.currency}/m²`, num: true },
      { w: 34, label: `Price (${CONFIG.currency})`, num: true },
    ];
    const cx = (i) => M + cols.slice(0, i).reduce((s, c) => s + c.w, 0);
    const cell = (i, text, align) => {
      const left = cx(i);
      doc.text(text, cols[i].num ? left + cols[i].w - 2 : left + 2, align,
        { align: cols[i].num ? 'right' : 'left' });
    };

    setFill(doc, [10, 58, 72]);
    doc.roundedRect(M, y - 5, FACT_W, 7, 1, 1, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(6.6);
    setText(doc, [255, 255, 255]);
    cols.forEach((c, i) => cell(i, c.label.toUpperCase(), y - 0.4));

    let ry = y + 8.5;
    for (const part of unit.units) {
      doc.setFont('helvetica', 'bold').setFontSize(9.5);
      setText(doc, INK);
      cell(0, part.code, ry);
      doc.setFont('helvetica', 'normal').setFontSize(9.5);
      cell(1, String(part.clinic), ry);
      cell(2, `${part.area} m²`, ry);
      setText(doc, MUTED);
      cell(3, part.meterPrice ? fmt(part.meterPrice) : '—', ry);
      setText(doc, INK);
      cell(4, fmt(part.price), ry);
      setDraw(doc, LINE); doc.setLineWidth(0.2);
      doc.line(M, ry + 3.2, M + FACT_W, ry + 3.2);
      ry += 9;
    }

    setFill(doc, [240, 250, 252]);
    doc.rect(M, ry - 5.4, FACT_W, 9, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(9.5);
    setText(doc, BRAND_DARK);
    cell(0, 'TOTAL', ry);
    cell(2, `${unit.area} m²`, ry);
    if (unit.meterPrice) cell(3, fmt(unit.meterPrice) + (unit.blendedRate ? '*' : ''), ry);
    cell(4, fmt(unit.price), ry);
    ry += 8;

    doc.setFont('helvetica', 'normal').setFontSize(7.6);
    setText(doc, MUTED);
    doc.text(`${floor.label}  ·  ${unit.type}`
      + (unit.blendedRate ? `   * blended rate, derived from the combined total` : ''),
    M, ry);
    factsBottom = ry;
  } else {
    const facts = [
      ['Unit code', unit.code],
      ['Clinic number', String(unit.clinic)],
      ['Floor', floor.label],
      ['Type', unit.type],
      ['Indoor area', `${unit.area} m²`],
      ['Price per m²', unit.meterPrice ? fmtMoney(unit.meterPrice) : '—'],
      /* The list price, before any plan discount, so the customer sees what the
       * discount in the box beside it comes off (Muhanad, 2026-11-05). */
      ['Price before discount', fmtMoney(unit.price)],
    ];
    facts.forEach(([k, v], i) => {
      const yy = y + i * 11;
      doc.setFont('helvetica', 'normal').setFontSize(9);
      setText(doc, MUTED);
      doc.text(k.toUpperCase(), M, yy);
      doc.setFont('helvetica', 'bold').setFontSize(12);
      setText(doc, INK);
      doc.text(v, M + 52, yy);
      setDraw(doc, LINE); doc.setLineWidth(0.2);
      doc.line(M, yy + 3.6, M + FACT_W, yy + 3.6);
    });
    factsBottom = y + (facts.length - 1) * 11 + 3.6;
  }

  // Headline price block
  const bx = PW - M - 118;
  setFill(doc, BRAND_DARK);
  doc.roundedRect(bx, y - 8, 118, 46, 3, 3, 'F');
  doc.setFont('helvetica', 'normal').setFontSize(9);
  setText(doc, [255, 255, 255]);
  doc.text(plan.cash ? 'PRICE AFTER CASH DISCOUNT'
    : plan.remainingDiscount ? 'PRICE AFTER DISCOUNT'
      : unit.combined ? 'TOTAL COMBINED PRICE' : 'TOTAL UNIT PRICE', bx + 10, y + 2);
  doc.setFont('helvetica', 'bold').setFontSize(22);
  const headline = fmt(summary.netPrice);
  doc.text(headline, bx + 10, y + 15);
  // Measure while the 22pt bold face is still selected — getTextWidth reports
  // the width at the *current* size, so measuring after switching to 10pt put
  // "EGP" on top of the number.
  const headlineW = doc.getTextWidth(headline);
  doc.setFont('helvetica', 'normal').setFontSize(10);
  doc.text(CONFIG.currency, bx + 10 + headlineW + 3, y + 15);
  doc.setFontSize(8.5);
  /* On a combined offer the "area x rate" line is dropped: with two different
   * rates the product does not equal the price being quoted above it, and a
   * total that does not foot is the fastest way to lose a customer's trust. */
  doc.text(plan.cash
    ? `${pctLabel(plan.discount)} discount on ${fmt(summary.originalPrice)} ${CONFIG.currency}`
    : plan.remainingDiscount
      ? `Saves ${fmt(summary.discount)} on ${fmt(summary.originalPrice)} ${CONFIG.currency}`
    : unit.combined
      ? `${unit.count} clinics  ·  ${unit.area} m² combined`
      : `${unit.area} m² × ${fmt(unit.meterPrice || 0)} ${CONFIG.currency}/m²`, bx + 10, y + 24);
  doc.text(`Delivery ${CONFIG.deliveryMonths / 12} years from contract`, bx + 10, y + 31);

  // Plan summary strip, clear of whichever column runs longer.
  y = Math.max(y + 74, factsBottom + 14);
  doc.setFont('helvetica', 'bold').setFontSize(11);
  setText(doc, BRAND_DARK);
  doc.text(`Selected plan — ${plan.label}`, M, y);
  y += 8;
  /* An exclusive offer lists each payment the flyer names, on its own: the down
   * payment, the payment after one year (and two), then the discount. */
  const strip = plan.remainingDiscount
    ? [...summary.downParts.map((p) => [p.month === 0 ? 'Down payment'
          : `After ${p.month / 12} year${p.month === 12 ? '' : 's'}`, fmtMoney(p.amount)]),
       /* A plain hyphen: the PDF's built-in Helvetica has no U+2212 minus. */
       [`${pctLabel(summary.discountRate)} off the remaining`, '-' + fmtMoney(summary.discount)],
       [`Quarterly x ${summary.instalmentCount}`, fmtMoney(summary.instalmentAmount)],
       ['Maintenance (10%)', fmtMoney(summary.maintenance)],
       ['Total payable', fmtMoney(summary.totalPayable)]]
    : plan.cash
    ? [['Cash payment', fmtMoney(summary.netPrice)], ['Maintenance (10%)', fmtMoney(summary.maintenance)], ['Total payable', fmtMoney(summary.totalPayable)]]
    : [['Down payment', fmtMoney(summary.downPayment)],
       [`${summary.instalmentCount} quarterly instalments`, fmtMoney(summary.instalmentAmount)],
       ['Maintenance (10%)', fmtMoney(summary.maintenance)],
       ['Total payable', fmtMoney(summary.totalPayable)]];
  const cw = (PW - 2 * M) / strip.length;
  strip.forEach(([k, v], i) => {
    setDraw(doc, LINE); doc.setLineWidth(0.3);
    doc.rect(M + i * cw, y, cw, 22);
    doc.setFont('helvetica', 'normal').setFontSize(8.5);
    setText(doc, MUTED);
    doc.text(k, M + i * cw + 6, y + 8);
    doc.setFont('helvetica', 'bold').setFontSize(12);
    setText(doc, i === strip.length - 1 ? BRAND_DARK : INK);
    doc.text(v, M + i * cw + 6, y + 17);
  });
  footer(doc, unit, page);

  /* ---------- 6. payment schedule ---------- */
  doc.addPage(); page++;
  header(doc, 'Payment Schedule', `${plan.label} · from ${fmtDate(contractDate)}`);
  sectionTitle(doc, 'Full schedule', 34);

  /* Headline figures first, then the detail — the same order as the app, and
   * the order a customer asks the questions in. */
  const cards = plan.remainingDiscount
    ? [['PRICE AFTER DISCOUNT', fmt(summary.netPrice),
        `saves ${fmt(summary.discount)} · ${pctLabel(summary.discountRate)} off the remaining`],
       ['DOWN PAYMENT', fmt(summary.downParts[0].amount),
        /* "+ 492,000 at years 1 & 2" when the later payments match, which keeps
           the line inside the card; otherwise each one is named. */
        (() => {
          const later = summary.downParts.slice(1);
          return new Set(later.map((p) => p.amount)).size === 1
            ? `on contract + ${fmt(later[0].amount)} at year${later.length > 1 ? 's' : ''} `
              + later.map((p) => p.month / 12).join(' & ')
            : `on contract + ${later.map((p) => `${fmt(p.amount)} at year ${p.month / 12}`).join(', ')}`;
        })()],
       ['QUARTERLY INSTALMENT', fmt(summary.instalmentAmount),
        `${summary.instalmentCount} payments`
          + (summary.afterDelivery ? ` from ${fmtDate(summary.firstInstalmentDate)}` : ` over ${summary.years} years`)],
       ['TOTAL PAYABLE', fmt(summary.totalPayable),
        `incl. ${pctLabel(CONFIG.maintenanceRate)} maintenance`, true]]
    : plan.cash
    ? [['CASH PRICE', fmt(summary.netPrice), `after ${pctLabel(plan.discount)} discount`],
       ['YOU SAVE', fmt(summary.discount), `off ${fmt(summary.originalPrice)}`],
       ['MAINTENANCE', fmt(summary.maintenance), `${pctLabel(CONFIG.maintenanceRate)} of the unit price`],
       ['TOTAL PAYABLE', fmt(summary.totalPayable), CONFIG.currency, true]]
    : [['CONTRACT PRICE', fmt(summary.netPrice),
      unit.combined ? `${unit.area} m² · ${unit.count} clinics` : `${unit.area} m² clinic`],
       ['DOWN PAYMENT', fmt(summary.downPayment),
        summary.downParts.length > 1
          ? `${pctLabel(summary.downPct)} in ${summary.downParts.length} parts`
          : `${pctLabel(summary.downPct)} on contract`],
       ['QUARTERLY INSTALMENT', fmt(summary.instalmentAmount),
        `${summary.instalmentCount} payments over ${summary.years} years`],
       ['TOTAL PAYABLE', fmt(summary.totalPayable),
        `incl. ${pctLabel(CONFIG.maintenanceRate)} maintenance`, true]];

  const CARD_H = 17, CARD_GAP = 3;
  const cardW = (PW - 2 * M - CARD_GAP * (cards.length - 1)) / cards.length;
  cards.forEach(([label, value, sub, strong], i) => {
    const cx = M + i * (cardW + CARD_GAP);
    if (strong) {
      setFill(doc, BRAND_DARK);
      doc.roundedRect(cx, 42, cardW, CARD_H, 2, 2, 'F');
    } else {
      setFill(doc, [250, 253, 254]); setDraw(doc, LINE); doc.setLineWidth(0.3);
      doc.roundedRect(cx, 42, cardW, CARD_H, 2, 2, 'FD');
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.5);
    setText(doc, strong ? [205, 232, 240] : MUTED);
    doc.text(label, cx + 5, 48);
    doc.setFont('helvetica', 'bold').setFontSize(13);
    setText(doc, strong ? [255, 255, 255] : INK);
    doc.text(value, cx + 5, 54.5);
    doc.setFont('helvetica', 'normal').setFontSize(6.5);
    setText(doc, strong ? [205, 232, 240] : MUTED);
    doc.text(sub, cx + 5, 58.5);
  });

  /* One table across the whole page, drawn like a sheet (Muhanad, 2026-11-05,
   * after Main Marks and Najm): a dark header row, every row shaded, one
   * lighter and the next darker, no hairlines, and a frame round the lot.
   * The down payments carry a brand bar on the left, the maintenance an amber
   * one, so the shading still alternates. Maintenance closes the schedule
   * (scheduleByYear puts it last), then the total. A schedule too long for the
   * page runs onto a "continued" page with the header repeated. */
  const COLS = [
    { w: 26, label: 'Year' },
    { w: 72, label: 'Installment' },
    { w: 44, label: 'Date' },
    { w: 47, label: `Amount (${CONFIG.currency})`, num: true },
    { w: 34, label: '%', num: true },
    { w: 42, label: 'Yearly %', num: true },
  ];
  const TABLE_W = COLS.reduce((s, c) => s + c.w, 0);   // 265 = PW - 2M
  const ROW_H = 5.9;
  const HEAD_H = 7;
  const ROW_A = [247, 251, 252], ROW_B = [229, 240, 244];
  const BOTTOM = PH - 18;                               // clear of the footer rule
  let headY = 65;

  /** x of a column's left edge. */
  const cellX = (i) => M + COLS.slice(0, i).reduce((s, c) => s + c.w, 0);
  const put = (i, text, yy) => {
    const c = COLS[i];
    doc.text(text, c.num ? cellX(i) + c.w - 4 : cellX(i) + 4, yy, { align: c.num ? 'right' : 'left' });
  };

  const drawHead = (yy) => {
    setFill(doc, [10, 58, 72]);                       // --brand-ink
    doc.rect(M, yy, TABLE_W, HEAD_H, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(7);
    setText(doc, [255, 255, 255]);
    COLS.forEach((c, i) => put(i, c.label.toUpperCase(), yy + 4.7));
  };
  const frame = (top, bottom) => {
    setDraw(doc, [10, 58, 72]); doc.setLineWidth(0.35);
    doc.rect(M, top, TABLE_W, bottom - top, 'S');
  };

  /* Percentages are of the ORIGINAL price, not the discounted one. On a cash
   * plan the discount and the maintenance are both quoted against the list
   * price, so basing the column on the net price would print maintenance as
   * 15.38% two lines under a card that calls it 10%. */
  const blocks = scheduleByYear(rows, summary.originalPrice);
  const flat = [];
  for (const b of blocks) {
    b.rows.forEach((r, i) => flat.push({
      ...r, block: b, first: i === 0, last: i === b.rows.length - 1,
    }));
  }

  drawHead(headY);
  let yy = headY + HEAD_H, n = 0, topOfPage = true;
  for (const r of flat) {
    if (yy + ROW_H > BOTTOM) {
      frame(headY, yy);
      footer(doc, unit, page);
      doc.addPage(); page++;
      header(doc, 'Payment Schedule (continued)', plan.label);
      sectionTitle(doc, 'Full schedule', 34);
      headY = 46;
      drawHead(headY);
      yy = headY + HEAD_H; n = 0; topOfPage = true;
    }
    const base = yy + 4.1;
    setFill(doc, n % 2 ? ROW_B : ROW_A);
    doc.rect(M, yy, TABLE_W, ROW_H, 'F');
    if (r.down || r.maintenance) {
      setFill(doc, r.down ? BRAND : [214, 160, 40]);
      doc.rect(M, yy, 1.4, ROW_H, 'F');
    }

    // Year label: on the block's first row, or again at the top of a new page.
    if ((r.first || topOfPage) && r.block.label) {
      doc.setFont('helvetica', 'bold').setFontSize(7.6);
      setText(doc, [10, 58, 72]);
      put(0, r.block.label.replace('On contract', 'Contract'), base);
    }

    const strong = r.down || r.maintenance;
    doc.setFont('helvetica', strong ? 'bold' : 'normal').setFontSize(8.4);
    setText(doc, r.maintenance ? BRAND_DARK : INK);
    put(1, r.maintenance ? `${r.label} — ${r.note.toLowerCase()}` : r.label, base);

    doc.setFont('helvetica', 'normal').setFontSize(8.4);
    setText(doc, MUTED);
    put(2, fmtDate(r.date), base);

    doc.setFont('helvetica', strong ? 'bold' : 'normal');
    setText(doc, INK);
    put(3, fmt(r.amount), base);

    doc.setFont('helvetica', 'normal').setFontSize(8);
    setText(doc, MUTED);
    put(4, fmtPct(r.pct), base);

    if (r.last) {
      doc.setFont('helvetica', 'bold').setFontSize(8);
      setText(doc, BRAND_DARK);
      put(5, fmtPct(r.block.pct), base);
    }
    yy += ROW_H; n++; topOfPage = false;
  }

  // The total, on the dark band, inside the frame.
  if (yy + ROW_H + 1 > BOTTOM) {
    frame(headY, yy);
    footer(doc, unit, page);
    doc.addPage(); page++;
    header(doc, 'Payment Schedule (continued)', plan.label);
    headY = 46; drawHead(headY); yy = headY + HEAD_H;
  }
  setFill(doc, [10, 58, 72]);
  doc.rect(M, yy, TABLE_W, ROW_H + 1, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(8.6);
  setText(doc, [255, 255, 255]);
  put(1, 'Total payable', yy + 4.6);
  put(3, fmt(summary.totalPayable), yy + 4.6);
  put(4, fmtPct((summary.totalPayable / summary.originalPrice) * 100), yy + 4.6);
  yy += ROW_H + 1;
  frame(headY, yy);
  footer(doc, unit, page);

  /* ---------- 7. terms ---------- */
  doc.addPage(); page++;
  header(doc, 'Terms & Notes', `${unit.combined ? 'Units' : 'Unit'} ${unit.code}`);
  y = sectionTitle(doc, 'Terms', 34);
  const terms = [
    /* State the combination first. Everything below quotes one price, and the
     * customer needs to know up front that it covers more than one clinic. */
    ...(unit.combined ? [
      `This offer covers ${unit.count} clinics on the ${floor.label.toLowerCase()} — `
      + `${unit.units.map((p) => `${p.code} (${p.area} m²)`).join(', ')} — offered together as a `
      + `single ${unit.area} m² unit. All figures below are for the clinics combined, and they `
      + `are offered as one transaction rather than individually.`,
    ] : []),
    `Delivery is ${CONFIG.deliveryMonths / 12} years from the date of contract.`,
    `Maintenance is ${pctLabel(CONFIG.maintenanceRate)} of the original unit price, payable one year before delivery.`,
    summary.afterDelivery
      ? `Instalments are payable quarterly, beginning three months after delivery: the first on `
        + `${fmtDate(summary.firstInstalmentDate)}, counting from the contract date of ${fmtDate(contractDate)}.`
      : `Instalments are payable quarterly, beginning three months after the contract date of ${fmtDate(contractDate)}.`,
    plan.cash
      ? `The cash price reflects a ${pctLabel(plan.discount)} discount on the original unit price. Maintenance is calculated on the original price.`
      : plan.remainingDiscount
      ? `${plan.validUntil ? 'Exclusive offer' : 'This plan'}: ${plan.blurb}. The ${pctLabel(plan.remainingDiscount)} discount applies only to the `
        + `${fmt(summary.remainingBeforeDiscount)} ${CONFIG.currency} remaining after the down payment and the later `
        + `payment${summary.downParts.length > 2 ? 's' : ''}, and saves ${fmt(summary.discount)} ${CONFIG.currency}. `
        + 'Maintenance is calculated on the original price.'
        + (plan.validUntil ? ` The offer is available until the end of `
          + `${new Date(...plan.validUntil.split('-').map((n, i) => (i === 1 ? n - 1 : +n))).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.` : '')
      : (plan.blurb
        ? `This plan is ${plan.blurb}.`
        : `This plan is ${pctLabel(plan.down)} down payment with the balance over ${plan.years} years.`),
    'Prices are quoted in Egyptian Pounds and exclude any government fees or taxes payable on transfer.',
    'Unit availability is live at the time this offer was generated and is not a reservation. Availability is confirmed only on signature of a reservation form.',
    'This document is an indicative offer for discussion and does not constitute a contract.',
  ];
  doc.setFont('helvetica', 'normal').setFontSize(9.5);
  terms.forEach((t) => {
    setFill(doc, BRAND);
    doc.circle(M + 1.4, y - 1.2, 1, 'F');
    setText(doc, INK);
    const lines = doc.splitTextToSize(t, PW - 2 * M - 8);
    doc.text(lines, M + 5, y);
    y += lines.length * 5 + 3.5;
  });

  y += 6;
  doc.setFont('helvetica', 'bold').setFontSize(10.5);
  setText(doc, BRAND_DARK);
  doc.text(`Eliwah Group  ·  ${CONFIG.name}`, M, y);
  doc.setFont('helvetica', 'normal').setFontSize(9.5);
  setText(doc, MUTED);
  // Only the contact details this project actually supplied.
  const c = CONFIG.contact || {};
  const contactLine = [c.web, c.address, c.phone, c.email].filter(Boolean).join('   ·   ');
  if (contactLine) doc.text(contactLine, M, y + 6);
  footer(doc, unit, page);

  return { doc, filename: offerFilename(unit, floor) };
}

/**
 * Build the offer and hand it to the agent.
 *
 * On a phone the point of this app is to get a PDF into a WhatsApp chat, so the
 * share sheet is the primary path: it passes the actual file, which lands in
 * the conversation as an attachment the customer can open. Desktop browsers
 * mostly cannot share files, so they fall through to a download — as does an
 * agent who dismisses the share sheet without picking anything.
 *
 * @returns {Promise<'shared'|'downloaded'>}
 */
async function deliverOffer(unit, plan, floor, contractDate = new Date()) {
  const { doc, filename } = await buildOfferPDF(unit, plan, floor, contractDate);
  const file = new File([doc.output('blob')], filename, { type: 'application/pdf' });

  if (canShareFiles()) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (err) {
      // The agent closing the sheet is a decision, not a failure — don't then
      // download a file they just declined to send.
      if (err && err.name === 'AbortError') return 'shared';
      console.warn('share failed, downloading instead:', err && err.message);
    }
  }
  doc.save(filename);
  return 'downloaded';
}

/**
 * Whether this browser can put a PDF into the system share sheet.
 *
 * Capability alone is the wrong question, and asking it was a live bug: desktop
 * Chrome on Windows answers yes to canShare({files}), then opens an OS flyout
 * from navigator.share and NEVER settles the promise. issueOffer() re-enables
 * its buttons in a `finally`, so that `finally` never ran and both buttons
 * stayed dead until the page was reloaded — with no error anywhere, because a
 * promise that never settles does not throw.
 *
 * So it must also be a mobile device. maxTouchPoints cannot answer that — a
 * touchscreen laptop reports 10 — which is why this defers to the same
 * userAgentData/pointer check telemetry uses. Desktop now falls through to the
 * download path, which is what it should always have done.
 */
function canShareFiles() {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
    if (typeof telemetryDevice === 'function' && telemetryDevice() === 'desktop') return false;
    return navigator.canShare({ files: [new File([new Blob()], 'probe.pdf', { type: 'application/pdf' })] });
  } catch {
    return false;
  }
}
