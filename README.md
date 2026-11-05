# Eliwah Group — Offer Generator

Sales-offer generator for Eliwah Group's projects. Static web app, no server or
database. Agent picks a **project → floor → one or more clinics on the floor
plan → payment plan**, then downloads a branded 7-page A4-landscape PDF offer:

1. Cover — exterior render, unit code
2. The Project — description, key advantages, two renders
3. Location — map from the fact sheet
4. Floor plan — the chosen clinic(s) shaded
5. Your Unit — details and headline price, or a breakdown when clinics are combined
6. Payment Schedule — every instalment
7. Terms

Built the same way as the Ion and Butterfly generators, with one important
difference: **the inventory is live**.

Two projects are connected, both reading their own published Google Sheet:

| Project | Building | Inventory | Offers |
|---|---|---|---|
| **EMC** — EastHUB Medical Center, El Yasmeen, New Cairo | G+3; 34 clinics per medical floor, second and third | live | yes |
| **9MC** — 99 Medical Center, MU23, New Capital | 37 clinics per floor, third to ninth | live | yes |

Note they are in **different cities**. Every piece of project content in the PDF —
description, advantages, renders, location map, contact details — is per project
in `js/config.js` under `story`, `place` and `contact`. None of it is hardcoded
in `js/pdf.js`, because it was, and the 9MC offer went out showing EMC's renders
and a map of New Cairo. `scripts/test.js` now fails if two projects share an
image or if a live project is missing its own content.

### Payment plans

Since 2026-11-05 both projects have the same **two** plans, and nothing else
(no cash plan, no exclusive offers):

| Plan | On contract | After one year | Discount | The rest |
|---|---|---|---|---|
| 15% Down Payment | 15% | 15% | **20%** off the remaining 70% | 16 quarterly instalments |
| 20% Down Payment | 20% | 20% | **30%** off the remaining 60% | 16 quarterly instalments |

The down payment and the year-one payment are shares of the **original** price.
The discount comes off what remains after both. The instalments start **three
months after delivery** and run four years. On 1,000,000: 15/15 pays 16 x 35,000,
20/20 pays 16 x 26,250. Every figure is pinned by hand in `scripts/test.js`.

### Delivery and maintenance

| Project | Delivery | Maintenance | First instalment |
|---|---|---|---|
| EMC | 3 years (36 months) | 10%, month 24 | month 39 |
| 9MC | 3.5 years (42 months) | 10%, month 30 | month 45 |

Maintenance is a single payment **one year before delivery**, calculated on the
original (pre-discount) price, on both plans (confirmed 2026-11-05).

### The schedule table

The app and page 6 of the PDF show the same thing: four headline cards (contract
price, down payment, quarterly instalment, total payable) over a table grouped
into **year blocks** — `Year | Installment | Date | Amount | % | Yearly %`.

Percentages are shares of the **original** unit price. On a 9MC cash plan that
makes the payment read 70% and maintenance 10%, matching how they were quoted,
instead of measuring both against the discounted price.

### Dates

Every schedule is anchored to a **contract date**, which is the day the proposal
is generated. The first instalment falls three months later, then quarterly, and
the schedule shows real calendar dates (`11 Nov 2026`) with the relative point
underneath. Month-ends clamp correctly — 30 Nov + 3 months is 28 Feb, not 2 Mar.

### Held units

`excludedUnits` in a project's config withholds specific units from sale
whatever the sheet says. They still show on the plan — greyed, dashed, with the
reason on hover — so nobody wonders where they went, but they cannot be selected
and `buildOfferPDF` refuses them outright as a second line of defence.

Nothing is currently held on either project.

### Corrections to the sheet

`unitOverrides` corrects a unit where the sheet and the architectural drawing
disagree and the drawing has been accepted as right:

```js
unitOverrides: {
  MC930: { area: 20, reason: 'why the sheet is wrong' },
}
```

An override replaces the **area** and re-derives the price per m² from the total
price, so the offer still foots: area × meter price = the price ops set. The
total price is never overridden — that number belongs to the sheet. The
correction shows in the app's warning banner rather than being applied silently.

Delete the entry once ops fix the sheet; the app then just uses the sheet.

**Currently empty, on purpose.** MC922 was overridden here to force the
drawing's 19 m² over the sheet's 23 m². Operations later confirmed **23 m² is
correct** and withdrew the unit, so the override was wrong and has been removed.
The revised 9MC master plan (2026-10-01, `raw/9mc-masterplan-2026-10-01.pdf`)
now prints 23 m² for clinic 22, so the drawing and operations agree on it.

That revision also changed clinic 27 from 28 to **29 m²** and clinic 28 from 29
to **33 m²**, while the sheet still says 28 and 29 for MC927 / MC928. The app
flags both on load, which is the right behaviour: one of the two sources needs
correcting. Clinic 28's traced outline (about 34.5 m²) supports the drawing.
Prices still come from the sheet.

To replace the 9MC drawing again: render page 2 of the new PDF with `pdftoppm`
and crop to the box the outlines were traced against — at 150 dpi
`-x 915 -y 644 -W 1729 -H 786` for `assets/plan-9mc.jpg` and `raw/map9.png`, at
300 dpi `-x 1830 -y 1288 -W 3457 -H 1571` for `assets/pdf/plan-9mc.jpg`. Check
the new page still lines up with the old one first (the 2026-10-01 page sat 2px
lower-right at 300 dpi than the original), then run
`node scripts/verify-plan.js mc9` and bump `CACHE` in `sw.js` — artwork is
cached on phones until it changes.

## Adding a project

Everything for a project lives in one object in [`js/config.js`](js/config.js).
To bring another project online:

1. Drop the card render in `assets/projects/` and point `card` at it
2. Fill in `sheetId` / `sheetTab` for its published sheet
3. Fill in `floors` (with a plan image per floor) and `plans`
4. Fill in `story`, `place` and `contact` from **that project's own** fact sheet,
   and drop its renders and location map in `assets/pdf/` — never reuse another
   project's, and never write the copy yourself; it goes out over Eliwah's name.
   **No phone number on `contact`** — Eliwah asked for it off the offer on
   2026-08-13; `pdf.js` drops absent fields, so just leave it out
5. Set `live: true`

No other file needs touching. `CONFIG` is simply whichever project is selected,
and every other module reads it at call time.

Each building's geometry is an entry in `PLANS` in [`js/plan.js`](js/plan.js),
referenced by the project's `planKey`. Because the plan is drawn as pins, a new
building only needs **one point per room** — not traced outlines — so adding one
is an afternoon rather than a day. Check placement with:

```
node scripts/verify-plan.js mc9    # draws the pins back onto the drawing
```

That needs the working render at `raw/map<key>.png`; regenerate it with
`pdftoppm` from the source layout PDF if it isn't there (`raw/` isn't deployed).

## The live sheet — read this first

Inventory comes from a published Google Sheet, re-read **on every page load**. A
unit whose status changes to sold stops being offerable; a unit added to the
sheet appears. No rebuild, no redeploy, no developer involved.

- Sheets: `sheetId` per project in [`js/config.js`](js/config.js)
- Published via **File → Share → Publish to web → (tab) → CSV**
- Read through the `gviz` endpoint, which sends `Cache-Control: no-cache` and
  echoes the caller's origin, so data is always current and CORS always works.
  `/export?format=csv` is the fallback.
- Each attempt times out after **6 seconds**. Without that a hung connection
  never resolves and the app sits on "Loading inventory…" forever instead of
  falling back to the saved copy.

### Prefetched, so the wait doesn't land on the click

Both sheets are fetched **in parallel the moment the app opens**, before a
project has been picked. Choosing one takes an agent a few seconds; that time
used to be dead, and the whole wait arrived after the click — about a second
warm, and four seconds on a cold visit where the fetch competed with the service
worker downloading the app shell. Picking a project is now effectively instant
(single-digit milliseconds) because the data is already in hand.

It is the same request, started earlier. Nothing is cached between page loads
and the inventory is no less live. Three rules keep it honest:

- **Only the raw CSV is prefetched.** Parsing reads `CONFIG` for holds,
  overrides and status lists, so it must happen with `CONFIG` pointing at the
  project being parsed. That is why `fetchSheetCSV()` takes URLs and returns
  text and nothing else — starting a fetch for a project that isn't selected has
  to be impossible to get wrong.
- **A prefetch older than 45 seconds is thrown away** and the sheet re-read. An
  agent who leaves the app open and comes back must not be shown availability
  from when the page was opened.
- **Refresh always goes to the network.** Its entire purpose is "tell me what is
  true right now", so it never answers from a prefetch.

⚠️ **The operations team must edit the published Google Sheet.** The inventory
originally arrived as an uploaded `.xlsx`; an Excel file in Drive has no CSV
endpoint and cannot be synced. If anyone goes back to editing a `.xlsx`, the app
keeps serving old prices while looking perfectly healthy. Rename any leftover
Excel copy to `OLD — DO NOT USE`.

⚠️ **The published tab is world-readable to anyone with the URL.** Keep internal
columns (client names, broker, commission, cost) on a different tab and publish
only the clean one.

### Expected columns

`Project · Type · Floor · Unit Code · Indoor area · Indoor meter price · Total unit price · Status`

Header names are matched against a list of aliases in `js/sheet.js`, so minor
renaming is tolerated. Only `Unit Code`, `Total unit price` and `Status` are
strictly required.

### Unit codes

`C313` (EMC) and `MC915` (9MC) are letters + floor digit + two-digit clinic, so
`MC915` is clinic 15 on floor 9. The last two digits match the
number printed on the floor plan. This is what makes the plan clickable, so the
scheme must hold. Codes that don't parse are skipped and reported in the app.

### Selecting a unit

Hovering a room opens a card with the code, area, price per m² and total, plus a
**Select this clinic** button. Hovering a row in the list highlights the matching
room on the plan, so the agent never has to hunt for a code on the drawing. The
list sorts by clinic number, price or area.

`#C319` on the URL opens straight to that unit with its card showing. If that
unit has since sold, the app says so rather than failing silently.

## Combined offers — two clinics, one price

Brokers regularly sell two adjacent clinics as one larger suite — "two 18 m²
units" — and the customer wants **one price and one schedule**, not two offers
stapled together. Clicking a room is therefore a **toggle**: pick a second and
both go into the same offer.

- **No fixed cap.** Two is the normal case; three or more work identically.
- **One floor.** Clinics in one offer must share a floor, so changing floor
  clears the selection. A deep link naming clinics on two floors keeps the first
  floor's and says why.
- **The running selection sits above the plan** — a chip per clinic, the
  combined area and the combined price. It is the only thing standing between an
  agent and issuing a two-clinic offer thinking they picked one.
- `#C313+C314` shares a combined offer as a single link.

Everything downstream still takes **one** unit-shaped object. `combineUnits()`
in `js/engine.js` builds it, and a single clinic goes through the same path so
there is one code path rather than two.

| Field | How it combines |
|---|---|
| Price | Plain sum. The sheet is the authority; nothing is recalculated. |
| Area | Plain sum. |
| Price per m² | Carried across when every clinic shares the same rate. When they differ it is **derived from the totals and flagged blended**, because quoting one clinic's rate against the combined area would misstate the offer. |
| Availability | Available only if **every** part is. The refusal names the clinic at fault. |
| Maintenance | The usual 10%, on the combined original price. |

Combining is a packaging decision, not a discount: `scripts/test.js` checks that
two clinics bought together cost what they cost apart, to within the couple of
pounds that independent rounding can move.

On the offer itself, page 4 shades **both** rooms, page 5 becomes a per-clinic
breakdown table footing to a total, and page 7 opens by stating which clinics
are included. Where the rate is blended the PDF says so and drops the
"area × rate" line rather than printing a product that does not equal the price
above it.

### Outlined rooms, not pins

The plan **shades each clinic's own outline** (green available, amber reserved,
**red sold**, pale grey not released, brand blue for whatever is in the offer).

It used to draw a coloured circle per clinic instead. The polygons at the time
had been traced against a low-resolution render and were close but not exact,
and a highlight a few pixels off a wall reads as sloppy in front of a customer,
so a pin in the middle of the room was the safer choice.

Combined offers changed the trade-off: **two dots cannot show a customer that
two clinics adjoin**, which is the whole point of a two-clinic offer. Both plans
were retraced against the 300dpi renders on 2026-08-13 with
`scripts/make-tracer.js` and checked, so the rooms are now drawn. 9MC had never
had outlines at all.

`PLANS.<key>.outlines` in `js/plan.js` gates this. Set it false and that
building falls straight back to pins, in the app and in the PDF — useful if a
new building's geometry is not yet trustworthy.

Pins are still kept for every room: they anchor the hover card and are the
fallback. `scripts/test.js` checks that every outline contains its own pin, that
no two rooms overlap, and that every traced area agrees with the m² printed in
that room.

### Status handling — fails closed

Only `Available` / `Free` / `Open` (any case, any spacing) make a unit offerable.
`Reserved` / `On hold` show greyed. **Anything else — including a blank or a typo
— is treated as not available.** Hiding a free clinic costs a phone call; selling
a sold one costs a customer.

## Opening a new floor — no developer needed

**This is the handover promise: operations add rows to the sheet, the floor
appears.** Both towers repeat one clinic layout up several floors, and the unit
code carries its own floor digit, so `C219` and `C319` are the same room one
floor apart, as are `MC322` and `MC922`.

| Project | Floors set up | Rooms each |
|---|---|---|
| EMC | Second, Third | 34 |
| 9MC | Third to Ninth | 37 |

That is **68 EMC clinics and 259 9MC clinics** already wired. Any of them becomes
sellable the moment a row for it exists with a valid code, a price and the status
`Available`. `released: false` in `js/config.js` is only the fallback label —
app.js treats a floor as live as soon as the sheet has rows for it.

`scripts/test.js` proves this by generating a real offer for the first and last
room of every declared floor, so the promise is checked rather than assumed.

### The three things that still need a developer

1. **A clinic number that isn't on the drawing** — above 34 (EMC) or 37 (9MC).
   The unit appears in the list but gets no pin on the plan, and the plan page of
   the PDF comes out blank. Needs a pin adding to `js/plan.js`.
2. **A floor that isn't in `CONFIG.floors`** — EMC's Ground and First, or a 9MC
   floor below the third. Those units are parsed but never displayed, with no
   warning. Add the floor (and its drawing) to `js/config.js`.
3. **A different layout.** Everything here assumes the repeated floors are
   identical, which the client confirmed.

### Reused drawings and the floor name printed on them

EMC's drawing has `MEDICAL FLOOR / 3ND` printed in the courtyard, so reusing it
for the second floor would ship a second-floor clinic on paper saying third.
`PLANS.emc.floorLabel` in `js/plan.js` is a box that covers that text; the app
and the PDF both reprint the floor actually being sold, which also corrects the
drawing's own `3ND` typo. The fill colour is sampled from the courtyard so the
patch does not show as a white box.

The 9MC drawing prints no floor name, so floors three to nine share it untouched
(`floorLabel: null`).

Delete the patch as soon as a real drawing exists for each floor.

## What's live right now

Only the **third floor** has inventory (15 of 34 clinics). The other 19 are not
yet released and render as "Not released" on the plan.

Ground and First (retail) and Second (medical) show as **Coming soon**. The
second floor is the same layout as the third and already has its plan wired up.

**Floors go live from the sheet, not from code.** `released: false` in
`js/config.js` is only the fallback label — the moment the sheet contains rows
for a floor, that floor becomes selectable on its own. Ground and First will also
need their floor plans dropped into `assets/` and referenced in `CONFIG.floors`.

## Payment maths — assumptions on record

Terms given by Eliwah Group (2026-11-05): the two plans above, 16 quarterly
instalments from three months after delivery, 10% maintenance one year before
delivery. The schedule is checked by `scripts/test.js` — every plan for
every unit sums exactly, with no drift.

Unlike the Ion generator, this has not been reconciled against a signed customer
offer; the client reviewed that and chose to proceed. Recording the assumptions
here so they can be corrected in one place if a real offer later disagrees. They
live in `js/config.js` / `js/engine.js`:

1. the first quarterly instalment falls **3 months** after contract
2. maintenance is a **single payment at month 18**, not spread
3. instalments are whole pounds, with the remainder absorbed by the **final**
   instalment so the schedule sums to the price exactly
4. there is **no club / parking / delivery fee** on top
5. cash buyers pay maintenance on the **original** price, not the discounted one

Each is a visible number on the customer's PDF, so if a signed offer or
reservation form turns up later, check it against these five points first.

## Structure

| Path | Purpose |
|---|---|
| `index.html`, `css/styles.css` | The app |
| `js/config.js` | **All projects** — sheet URLs, floors, payment plans, terms, and all PDF copy/assets |
| `js/sheet.js` | Live sync: fetch, CSV parse, normalise, validate |
| `js/plan.js` | Clinic outlines + pin positions for the clickable plan |
| `js/engine.js` | Payment schedule maths, and `combineUnits()` for combined offers |
| `js/pdf.js` | 7-page PDF export (jsPDF) |
| `js/app.js` | UI wiring |
| `js/data.js` | **Generated** — offline fallback snapshots, keyed by project |
| `assets/` | Floor plan (web + print), renders, location map |
| `scripts/` | Tooling, see below |
| `raw/` | Working files and test output — not deployed |

## Scripts

```
node scripts/test.js                        # 1381 checks: geometry, outlines, parser,
                                            # status, dates, schedules, combined
                                            # offers, and that each project has its
                                            # own PDF content
node scripts/test-pdf.js mc9 MC924 dp20     # render a real PDF outside the browser
node scripts/test-pdf.js emc C313+C314 dp10 # ...or a combined two-clinic offer
node scripts/verify-plan.js mc9             # draw the outlines onto the plan to check
node scripts/make-tracer.js                 # build the click-to-trace tool (below)
node scripts/snapshot.js                    # refresh the offline fallbacks
node scripts/make-brand.js                  # rebuild logos + home-screen icons
```

### Retracing a floor plan

`node scripts/make-tracer.js` writes `raw/trace.html` — a self-contained page
with both drawings embedded, seeded with the outlines already in `js/plan.js`.
Serve it over `http://localhost` (the clipboard needs a secure context), click
the corners of each room with the magnifier to place them exactly, then **Save
.js file** and paste the result back into `js/plan.js`.

It writes coordinates in the same reference space `js/plan.js` uses, so there is
no conversion step for an error to creep into, and it flags a room whose traced
area disagrees with the m² printed in it — which is how the 22/23 discrepancy
below was confirmed. Work is kept in the browser's `localStorage` as you go.

Always finish with `node scripts/verify-plan.js <key>` and **look at the
picture**. An outline on the wrong room is glaring there and invisible in a test.

Run `snapshot.js` before deploying so the offline fallback isn't stale.

## Sending the offer

The finished PDF is named for what it is, not for the unit:

```
EMC - 22m clinic offer Third Floor.pdf
EMC - 53m 2-clinic offer Third Floor.pdf     <- combined
```

That is the name a customer sees in their WhatsApp chat, so it reads as a
document rather than a reference code. Two clinics of the same size on the same
floor therefore produce the same name — the browser appends `(1)` on download,
and the unit code is on the cover of the PDF either way. A combined offer says
so in the name, because the total area alone would read as one unusually large
clinic.

**Send on WhatsApp** uses the Web Share API with the PDF attached, so the file
goes straight into a conversation with no download-then-attach step. The button
only appears where the browser can actually share a file — in practice Android
Chrome and iOS Safari. Everywhere else, and if the agent dismisses the share
sheet, it falls back to a plain download.

**Send on WhatsApp only appears on a handheld, and this is a fix, not a
limitation.** `navigator.canShare({files})` is a capability question, and desktop
Chrome on Windows answers *yes* — then `navigator.share` opens an OS flyout and
never settles the promise. Neither resolved nor rejected, so the `finally` that
re-enables the button never ran and both buttons stayed dead until a reload,
with no error anywhere. `canShareFiles()` now also asks whether this is a
handheld. `maxTouchPoints` cannot answer that — a touchscreen laptop reports 10.

## The WhatsApp post

The PDF is a one-to-one document: addressed to a customer, carrying a payment
schedule, landing in a chat as an attachment. That is the wrong shape for where
most sales actually start. Agents work broker groups, and in a group a PDF reads
as a formal offer nobody opens, while a formatted post with a plan image and a
price reads as a listing and gets forwarded.

So the teams stopped using the app for that step and started **retyping the post
by hand for every clinic** — observed 2026-08-22, and the reason this exists.
Retyping is slow, it drifts off-message, and it puts the price back in the hands
of whoever is typing.

`js/post.js` generates the post instead. The header is assembled from the same
live inventory row the PDF uses; the project copy comes from `CONFIG.post`,
transcribed from the team's own posts; the plan is rendered with the clinics
pinned. Two lengths:

| | text | images |
|---|---|---|
| **Short** | clinic, floor, price, terms | the plan, clinics pinned |
| **Full** | the above + the project story | the plan + the location map |

### The rules it exists to keep

- **The image never shows availability.** The on-screen plan colours every room
  green/amber/red; that is for the agent. This image is built from
  `CONFIG.planPrint` — the clean drawing the PDF uses — with only the offered
  rooms marked, because a post must never publish which clinics are already sold.
- **No deep link.** `#emc/C313` is how one agent sends another to a unit, but
  the app is a public static site: anyone holding that link has the whole
  inventory, every price and the generator itself.
- **The cash price, not the list price.** A post reading "السعر 7,540,000"
  beside "cash, 25% discount" tells a broker the discount is on top of a price
  that already has it. Both numbers appear, explicitly.
- **A split down payment says so.** 9MC's 20% plan is 10% on contract and 10% a
  year later. "20% down" against a plan the customer only half pays on the day
  is a worse quote than none — and it undersells the better terms.

### Two Arabic details worth knowing

- **Dual, not plural.** Arabic counts two of a thing differently from three, so
  `unitNounDual` is its own string in `CONFIG.post`. A combined offer is usually
  two clinics, so it is the case that gets seen — `2 عيادات` is how a machine
  writes it.
- **Unicode isolates.** The bidirectional algorithm cannot know `10%` is one
  atom and renders it `%10`. `iso()` wraps interpolated values, and skips any
  containing Arabic — forcing one left-to-right is the reordering it exists to
  prevent.

### Where the pin goes

Off the **top edge** of the room, not its centre. The drawing prints
`CLINIC 13 / 27 m²` at the centre of each room, and a pin on the centroid sits
on top of it — erasing the one label that tells a broker which unit the post is
about. Rooms on the top row have no corridor above them and the pin would leave
the image, so those hang inside from the bottom edge instead.

For a combined offer, a room whose pin would land inside another room in the
same offer gets none: the block is already shaded as one, and the room above
carries the pin for the pair. Rooms far apart still get one each.

## Installing it on a phone

`site.webmanifest` plus an `apple-touch-icon` make the app installable: **Add to
Home Screen** gives it the EG monogram and opens it full-screen without browser
chrome eating half the floor plan. Icons are in `assets/icons/`, rebuilt with
`node scripts/make-brand.js`.

Installing needs the app served over **HTTPS** (or `localhost`) — it will not
offer to install from a plain `http://` address on the LAN.

## Offline behaviour

If the sheet can't be reached, the app loads the baked-in snapshot, shows an
amber "Offline — showing saved data from …" pill and a banner telling the agent
to check availability before issuing an offer. It never silently serves stale
data as if it were live.

## Run locally

```
node scripts/snapshot.js      # optional, refresh fallback
python -m http.server 8000    # or any static server
```

Then open `http://localhost:8000`. Opening `index.html` directly by
double-clicking also works, but PDFs come out larger — `file://` blocks `fetch`,
so images route through jsPDF's canvas path and get re-encoded.

`#C313` on the URL opens straight to that unit, so a specific offer can be
shared as a link.

## Closed: the MC922 area

`MC922` was listed as 23 m² in the sheet while the drawing labels clinic 22 as
19 m². It was briefly forced to 19 m² through `unitOverrides`. **Operations
confirmed 23 m² is correct and withdrew the unit from sale**, so the override was
removed and the row is gone from the sheet — the app reports no warnings.

One loose end: the **drawing still prints 19 m²** for clinic 22 (and for clinic
23). If MC922 ever returns to the sheet at 23 m², the area check will flag it
again. That is deliberate — it means the drawing needs correcting, not the app.

Every other unit across both projects matches its drawing, and every total foots
to area × meter price.

## Still needed

- Confirm 9MC's maintenance rate (delivery is confirmed at 3.5 years)
- Correct the 9MC drawing, which prints 19 m² for clinics 22 and 23 where
  operations say 23 m². The retraced outlines are now a third, independent
  witness for this: those two rooms are drawn the same size as the 23 m² rooms
  beside them and trace to about 25 m².
- **Unresolved — 9MC clinics 1, 2 and 3.** Their outlines follow the drawn walls
  but trace 29–44% *smaller* than the 38 / 61 / 27 m² printed in them. So either
  those three labels are wrong in the same way 22 and 23 are, or the rooms
  extend past what the drawing shows. No price depends on it — the sheet is the
  authority for area and cost — but the drawing cannot be trusted for those
  rooms until Eliwah confirms. Recorded in `PLANS.mc9.areaMismatches`.
- EMC Ground / First floor plans, and a real per-floor drawing for each medical
  floor so the `floorLabel` patch can be deleted
- An EMC-specific logo, if one exists. The Eliwah Group lockup is now used
  throughout; there is no separate EMC or 9MC mark in the supplied artwork.
- Arabic, if wanted later. Text is centralised, but jsPDF needs an embedded
  RTL-capable font, which is a real piece of work — decide before launch.

## Asset provenance

- **Logos and icons**: there is no transparent original, only a square JPEG of
  the logo on a teal gradient. `scripts/make-brand.js` isolates the artwork by
  thresholding its luminance — the marks are pure white on mid-teal, and the ECG
  line behind them is *darker* than the ground, so one cut at 0.6 lifts exactly
  the glyphs. It then measures what it found and lays that out, which is what
  makes everything centred. Four outputs:

  | File | What | Used on |
  |---|---|---|
  | `assets/logo-eliwah.png` | full lockup, white | the page header |
  | `assets/logo-eliwah-dark.png` | full lockup, brand ink | the PDF cover's white band |
  | `assets/logo-mark.png` | monogram only, white | the PDF's 20mm header bar |
  | `assets/icons/icon-*.png` | monogram on the brand gradient | home screen |

  The header bar gets the monogram alone beside vector type, because the full
  lockup's wordmark is only about 2mm tall there and renders as grey mush.

  Two traps if you edit this script. Chrome refuses to open a window narrower
  than a few hundred pixels and silently widens the viewport instead, so small
  outputs have to be rendered large and scaled down with
  `--force-device-scale-factor` — otherwise the screenshot is a slice of a
  bigger layout. And `--screenshot` needs an absolute path on Windows or it
  writes nothing and still exits 0.

  Re-run it if the source logo is replaced, then check the two aspect ratios it
  prints against the constants at the top of `js/pdf.js`.
- Floor plans and cover/project renders: supplied by Eliwah Group
- EMC location map: cropped from page 16 of `_Fact Sheet (EMC).pdf`
- 9MC renders and location map: extracted from `_Fact Sheet (9MC).pdf` —
  `pdfimages -j -p` for the renders (pages 18 and 20, embedded JPEGs pulled at
  full resolution), and `pdftoppm -jpeg -r 250 -x 222 -y 1295 -W 1406 -H 1403`
  for the map on page 17, which is stored as Flate and so has no JPEG to extract
- 9MC copy: the description and key advantages are the client's own wording from
  pages 5, 6 and 16 of the same fact sheet
- The supplied aerial render was left out — a neighbouring building in it carries
  a real bank's signage, which does not belong in a client-facing offer.
