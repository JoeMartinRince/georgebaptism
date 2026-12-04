# Section removal report: gallery and RSVP

**Branch:** `content/george-baptism-text`
**Previous commits:** text phase `f75d7cb`, image phase `da5dfce`. The image phase is committed separately, before this change.
**Method:** steps 11 and 12 of the reviewed script `baseline-tools/apply-content.mjs`. Every edit is anchored, bracket- or element-matched and count-checked, with a dry run first. The script writes nothing on any mismatch. Afterwards it checks that the search index parses, the HTML `<div>` balance is unchanged and both modules pass `node --check`.

No CSS hiding was used. The elements are removed from the page structure, in both the hydrated page module and the HTML snapshot, so they match and hydration still works.

## 1. Sections removed

| Section | What it was | Page module | HTML snapshot |
|---|---|---|---|
| **Photo gallery** | The four-photo collage at the end of Our Family (`data-framer-name="Story Images"`, anchor `#images`, 4 scroll-animated "Story Image" cards). It is the only photo-gallery structure on the page. | Its `c("div",{className:"framer-1maaxam",…})` child removed from the Story section (6,619 chars) | `<div class="framer-1maaxam" … id="images">` removed (5,228 chars) |
| **RSVP** | `section#rsvp`: "Confirm attendance" eyebrow, "Will you be joining us?" heading, divider, and the form (full name, email, phone, will-you-attend select, number of guests, dietary select, message, Submit, success/error states) | The whole `c(h.section,{className:"framer-1rywi6a",…})` removed (9,586 chars). The Footer is a separate sibling and is untouched. | `<section … id="rsvp">…</section>` removed (14,032 chars) |

**Kept:** George's hero photo, the St. Thomas Church and Elite Hall photos in the Baptism cards, and the Our Family heading and family paragraph.

## 2. Navigation links removed

| Link | Where | Change |
|---|---|---|
| Sticky "│ RSVP │" button at the bottom of the screen | Desktop and tablet (already hidden on mobile) | The whole conditional element (`framer-sp0s0o`, 2 links to the RSVP section) removed from `toplevel-deps` (1,230 chars) and from the snapshot (1,494 chars) |
| "rsvp" text link at the top right of the header | Mobile | The link and its text are removed (`toplevel-deps` 298 chars; snapshot `<a …>rsvp</a>` and its Suspense markers). **The empty right-hand slot (`framer-w09ev`) is kept on purpose.** The mobile header is three flex slots (menu / G / rsvp), and deleting the slot itself would push the G off-centre. It now holds no link and no text. |

**Unchanged:** desktop and tablet nav (our family · ceremony · G · schedule · questions), mobile "menu", and the mobile menu overlay (our family · ceremony · schedule · questions). The gallery had no nav link, and the footer has no RSVP link. After the change, nothing on the site links to `#rsvp` or `#images` (checked automatically by the script).

## 3. Layout cleanup: one CSS value

The Our Family section was given `height: 200vh` on desktop and tablet, only to give the collage scroll room. Without the collage, that left about 1.5 screens of empty space. The template already uses `height: min-content` for this exact section on mobile, so step 12 applies that same value as the base rule (in the page module's CSS and the snapshot's CSS, one edit each).

The section now fits its text (471 px at 1440 wide), and The Baptism follows directly. No other spacing, typography or colour changed.

## 4. Files modified

| File | Change |
|---|---|
| `index.html` | Snapshot elements removed (collage, RSVP section, sticky RSVP button, mobile rsvp link); one CSS value; the four collage image-map entries restored to the template's own files |
| `assets/…/y6ZSYUymxHaXEGQZQAdkJUU8Pwrj7YxmbhgV8rxKmXA.Dh-FeRnD.mjs` (page) | Collage and RSVP section removed; one CSS value |
| `assets/…/toplevel-deps.BHJFF_M1.mjs` (nav) | Sticky RSVP button and mobile rsvp link removed |
| `assets/…/searchIndex-q02POgHq65cG.json` | 13 RSVP-only entries removed (heading "Will you be joining us?"; "rsvp", "Confirm Attendance", form labels, "Submit", the no-JS notice, "RSVP") |
| `assets/framerusercontent.com/images/{church,hall}-story.*`, `george-story-*` | **Deleted.** These 10 collage images were added in the image phase and are no longer used. The hero and card images, and all template image files, are untouched. |
| `baseline-tools/apply-content.mjs` | Steps 11 and 12, `cutExpr` and `cutTag` helpers, and a fix for deleting the last entry of a search-index array |

**What was not removed:** shared components and runtime still in use, such as the Framer form-field components the page imports, the Story Image component definition, CSS rules for removed classes, and `framerScrollSections` metadata. These are inert once their elements are gone, and removing shared code was out of scope. No words were globally deleted.

## 5. Test results (final state, 1440×1024 · 1024×768 · 390×844)

| Check | Desktop | Tablet | Mobile |
|---|---|---|---|
| Gallery present | no | no | no |
| RSVP section / form present | no | no | no |
| RSVP buttons or links anywhere | none | none | none (header slot empty, G centred) |
| Section order | Hero → Message → Our Family → Baptism → Schedule → Questions → Footer | same | same |
| Empty gaps | none (Our Family ends, then Baptism) | none | none |
| Nav labels | our family · ceremony · schedule · questions | same | Menu: same 4. The schedule link scrolls with no reload. |
| Hero "George" letter reveal | 6/6, 0→1→3→4→6 | 6/6 | 6/6 |
| Date counter (recorded from first paint) | 1→3 | 1→3 | 1→3 |
| Monogram G centred | 720 = 720 | 512 = 512 | 195 = 195 |
| Scroll reveals (schedule items, split headings) | opacity 1, all revealed | same | same |
| FAQ open / close, real clicks | 60→118→60, 60→146→60 | 56→114→56, 56→141→56 | 51→137→51, 51→164→51 |
| Falling flowers / catch by mouse, Enter, Space | 14 running / ✓ ✓ ✓ | 14 / ✓ ✓ ✓ | 14 / ✓ ✓ ✓ |
| View on Map (still non-navigating) | ✓ | ✓ | ✓ |
| Footer George centred, address and date | ✓ | ✓ | ✓ |
| Horizontal overflow | 0 | 0 | 0 |
| Hydration errors #418 / #422 / #425 | 0 | 0 | 0 |
| Console errors and exceptions | 0 | 0 | 0 |
| Missing assets | 0 (only the baseline Framer editor-bar 404, which was already in the original export) | 0 | 0 |
| Page height | 7,856 → 5,311 px | 8,041 → 5,926 px | 7,616 → 5,206 px |

**Note on the counter:** the interaction suite samples every 150 ms. With the lighter page, the 1→3 count now finishes about 0.1–0.2 s after first paint, so one run caught only the final "3" on mobile, and an earlier run did the same on tablet. A dedicated recorder that logs every value from the first frame confirmed 1→3 at all three sizes.

**Test data:** `implementation-test-results/section-removal-verify.json` (hydration, console, overflow and content snapshot) and `implementation-test-results/section-removal-interactions.json` (real-input interaction suite).

## 6. Screenshots (`section-removal-screenshots/`)

| Section | Desktop | Tablet | Mobile |
|---|---|---|---|
| Hero | [final-desktop-top](section-removal-screenshots/final-desktop-top.png) | [final-tablet-top](section-removal-screenshots/final-tablet-top.png) | [final-mobile-top](section-removal-screenshots/final-mobile-top.png) |
| Message | [final-desktop-message](section-removal-screenshots/final-desktop-message.png) | [final-tablet-message](section-removal-screenshots/final-tablet-message.png) | [final-mobile-message](section-removal-screenshots/final-mobile-message.png) |
| Our Family (no collage; Baptism follows) | [final-desktop-story](section-removal-screenshots/final-desktop-story.png) | [final-tablet-story](section-removal-screenshots/final-tablet-story.png) | [final-mobile-story](section-removal-screenshots/final-mobile-story.png) |
| Baptism cards | [final-desktop-ceremony](section-removal-screenshots/final-desktop-ceremony.png) | [final-tablet-ceremony](section-removal-screenshots/final-tablet-ceremony.png) | [final-mobile-ceremony](section-removal-screenshots/final-mobile-ceremony.png) |
| Schedule | [final-desktop-schedule](section-removal-screenshots/final-desktop-schedule.png) | [final-tablet-schedule](section-removal-screenshots/final-tablet-schedule.png) | [final-mobile-schedule](section-removal-screenshots/final-mobile-schedule.png) |
| Questions | [final-desktop-faq](section-removal-screenshots/final-desktop-faq.png) | [final-tablet-faq](section-removal-screenshots/final-tablet-faq.png) | [final-mobile-faq](section-removal-screenshots/final-mobile-faq.png) |
| Questions → Footer (no RSVP) | [final-desktop-bottom](section-removal-screenshots/final-desktop-bottom.png) | [final-tablet-bottom](section-removal-screenshots/final-tablet-bottom.png) | [final-mobile-bottom](section-removal-screenshots/final-mobile-bottom.png) |

## 7. Confirmation

The Framer runtime, every animation module and attribute, and the hero, monogram, approved text, photos, Baptism cards, Schedule, FAQ, Footer and flower effects are preserved. Typography, colours and breakpoints are unchanged. The only style change is the one height value described in section 3.

Not deployed. Stopped here for your review.

## 8. Run locally

```powershell
cd C:\Users\joema\Downloads\george-baptism-working
```
```powershell
node baseline-tools\serve.mjs . 4173
```
Then open http://localhost:4173/.
