# Implementation report: George's baptism invitation (text only)

**Branch:** `content/george-baptism-text`
**Safety tag:** `pre-text-implementation` (`a0f2c2d`, on `content/george-baptism-mapping`)
**`main`:** `0b735cb`, unchanged

The approved text was applied in 10 staged steps. For each step:

1. The step was run as a dry run.
2. It was applied by the single reviewed script, `baseline-tools/apply-content.mjs`. The script uses anchored replacements with expected counts and aborts without writing on any mismatch.
3. It was checked automatically.
4. It was tested for hydration at 3 viewports.
5. Its diff was reviewed.
6. Only then was it committed.

The Framer runtime, structure, CSS, animation IDs, images, fonts and breakpoints are unchanged. No framework was added and nothing was rebuilt.

## 1. Steps and commits

| Step | Commit | Content |
|---|---|---|
| — | `a0f2c2d` (tag `pre-text-implementation`) | Planning docs committed to the mapping branch, so the tree was clean before starting |
| 1 | `27f2ba8` | Removed schedule items 3–7 and FAQ items 3–10 (page module, SSR html, search index). Added `apply-content.mjs` and `verify-step.mjs`. |
| 2 | `07c4976` | Nav `our story` → `our family`. M3 monogram: one `G` in the centred slot, preset `framer-styles-preset-194cf46` / `QkoqPr4eB`, no CSS change. Added `interactions.mjs`. |
| 3 | `4a267a6` | Hero: `the holy baptism of` / `George` / second name and `&` empty / SUNDAY · JAN · 3 · 2027 · PALA; counter target 3 |
| 4 | `1695f05` | Invitation message heading and paragraph |
| 5 | `b1084e7` | Our Family: eyebrow, heading, family paragraph. Added `section-shots.mjs`. |
| 6 | `1fd9216` | Baptism eyebrow and heading; Holy Baptism and Reception & Lunch cards; View on Map buttons made non-navigating |
| 7 | `2df4771` | Schedule: "George’s Baptism Day", 11:30 AM Holy Baptism and 12:45 PM Reception & Lunch, with descriptions |
| 8 | `0f3c6bc` | FAQ: the 2 approved questions and answers |
| 9 | `96da98b` | Footer: George / St. Thomas Church, Arunapuram, Pala. / 3 january, 2027 |
| 10 | `ce39db9` | Metadata: title, description, og and twitter tags. Flower `aria-label` "Catch bouquet" → "Catch a flower". |
| — | this commit | This report, after and comparison screenshots, test-result JSONs, `baseline-tools/compare-shots.py` |

Every step had **0 console errors, 0 exceptions, 0 hydration errors (#418/#422/#425) and 0 horizontal overflow** at all 3 viewports. Per-step results are in `implementation-test-results/stepN.json`, and the final interaction run is in `implementation-test-results/ia-final.json`.

## 2. Modified files

`git diff --stat pre-text-implementation..HEAD` shows only the 5 approved site files, plus test tooling in `baseline-tools/`.

| File | Changed in steps |
|---|---|
| `index.html` (SSR snapshot and metadata) | 1–10 |
| `assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/y6ZSYUymxHaXEGQZQAdkJUU8Pwrj7YxmbhgV8rxKmXA.Dh-FeRnD.mjs` (page module) | 1, 3–9 |
| `.../toplevel-deps.BHJFF_M1.mjs` (nav and monogram) | 2 |
| `.../shared-lib.I8Ksv-Dq.mjs` (site title, description, flower label) | 10 |
| `.../searchIndex-q02POgHq65cG.json` | 1, 3–10 (re-parsed as valid JSON after every step) |

**Tooling, not site code:**
- `baseline-tools/apply-content.mjs`
- `baseline-tools/verify-step.mjs`
- `baseline-tools/interactions.mjs`
- `baseline-tools/section-shots.mjs`
- `baseline-tools/compare-shots.py`

**Preserved, as checked by the script after every step:**
- UTF-8, with no U+FFFD and literal typographic apostrophes (’);
- HTML escaping (`&amp;`);
- the letter-split span structure, with headings regenerated in exactly the original span form;
- the empty `<span style="white-space:nowrap"></span>` for the empty second name;
- `<div>` balance;
- `node --check` passing on every changed module.

### Corrections made to the checklist during implementation

Each mismatch made the script abort before writing anything. I then corrected the anchor or count and re-ran the dry run.

- Nav `>our story<` in html: the expected count is 1, not 2. The second match was in the message paragraph, and the mobile menu is not in the SSR.
- Monogram SSR anchors: use `">C</h3>` / `">O</h3>`, because a style attribute follows `dir="auto"`.
- FAQ region end anchor: the RSVP frame (`framer-1rywi6a`, `RSVP`).
- Footer anchors: these needed region scoping (`framer-1gkz7as` "Names" … `framer-1ib0qp9`) because the original strings were not unique.
- Step 1 search-index removal count: 31.
- Counter search entry: the original "211" (hidden 21 sizer plus visible 1) becomes "31".

## 3. Before and after screenshots

- **Before:** `baseline-screenshots/` (21 PNGs from the untouched baseline).
- **After:** `after-screenshots/` (24 PNGs: top, message, story, ceremony, schedule, faq, rsvp and bottom/footer at each viewport). Each was taken 13 s after load so the slow hero reveal has finished.
- **Side by side:** `compare-screenshots/` (21 PNGs, BEFORE left, AFTER right). Desktop and tablet are at half scale.

| Section | Desktop 1440×1024 | Tablet 1024×768 | Mobile 390×844 |
|---|---|---|---|
| Hero | [compare](compare-screenshots/desktop-1-hero.png) | [compare](compare-screenshots/tablet-1-hero.png) | [compare](compare-screenshots/mobile-1-hero.png) |
| Message | [compare](compare-screenshots/desktop-2-message.png) | [compare](compare-screenshots/tablet-2-message.png) | [compare](compare-screenshots/mobile-2-message.png) |
| Our Family | [compare](compare-screenshots/desktop-3-story.png) | [compare](compare-screenshots/tablet-3-story.png) | [compare](compare-screenshots/mobile-3-story.png) |
| Baptism | [compare](compare-screenshots/desktop-4-ceremony.png) | [compare](compare-screenshots/tablet-4-ceremony.png) | [compare](compare-screenshots/mobile-4-ceremony.png) |
| Schedule | [compare](compare-screenshots/desktop-5-schedule.png) | [compare](compare-screenshots/tablet-5-schedule.png) | [compare](compare-screenshots/mobile-5-schedule.png) |
| FAQ | [compare](compare-screenshots/desktop-6-faq.png) | [compare](compare-screenshots/tablet-6-faq.png) | [compare](compare-screenshots/mobile-6-faq.png) |
| RSVP (unchanged) | [compare](compare-screenshots/desktop-7-rsvp.png) | [compare](compare-screenshots/tablet-7-rsvp.png) | [compare](compare-screenshots/mobile-7-rsvp.png) |
| Footer | [after](after-screenshots/after-desktop-bottom.png) | [after](after-screenshots/after-tablet-bottom.png) | [after](after-screenshots/after-mobile-bottom.png) |

The layout, typography, ornaments, frame, flowers and images match the baseline. The only differences are the text and the shorter schedule and FAQ lists, which move later sections up.

## 4. Animation, interaction, hydration and console results (final run, after step 10)

These were tested with real CDP mouse and keyboard input in headless Edge, at each viewport (`baseline-tools/interactions.mjs`, final run after step 10). The animations were measured while running; I did not infer them from CSS.

| Check | Desktop 1440×1024 | Tablet 1024×768 | Mobile 390×844 |
|---|---|---|---|
| Hero "George" letter reveal | 6 letters, 0→1→2→4→6 | 6 letters, 0→2→3→5→6 | 6 letters, 0→2→3→5→6 |
| Hero name centred in its block | yes (257.9 = 257.9) | yes (512) | yes (195) |
| Date counter | 1→3 | 1→3 | 1→3 |
| Date and place | SUNDAY JAN 3 2027 PALA | same | same |
| Monogram G (H3, preset QkoqPr4eB) | ink centre 720 = viewport, 56 px, box 45 px | 512 = 512, 48 px, 38 px | 195 = 195, 40 px, 32 px |
| Nav | our family · ceremony · schedule · questions · RSVP | same | Mobile menu: our family · ceremony · schedule · questions. The schedule link scrolls to the section with no reload. |
| Split headings | all letters revealed | all revealed | all revealed |
| Schedule, 2 items | both animate to opacity 1 | both | both |
| FAQ 1 click open / close | 60→118→60 px | 56→114→56 | 51→137→51 |
| FAQ 2 click open / close | 60→146→60 px | 56→141→56 | 51→164→51 |
| View on Map ×2, real click | no navigation, no window; 109×17, pointer cursor, same colour | same | same |
| Falling flowers | 14 animations running | 14 | 14 |
| Catch flower by mouse / Enter / Space | caught / caught / caught | caught ×3 | caught ×3 |
| Flower label | "Catch a flower" | same | same |
| Footer | George centred (720), address and date correct | centred (512) | centred (195) |
| Horizontal overflow | 0 | 0 | 0 |
| Console errors, exceptions, hydration #418/#422/#425 | none | none | none |
| HTTP errors | none (apart from the 2 baseline 404s below) | none | none |
| Search index JSON | parses | parses | parses |

The `verify-step` run after step 10 shows the page title and meta description read the approved text at all 3 viewports.

## 5. Confirmations

- **The original ZIP is untouched.** `C:\Users\joema\Downloads\amorette-copy-site (2).zip` has SHA-256 `FEB958055C0C0C87B15428B4EA002B355D6858330640DA875A315AC9B4D7C7D2` and is 28,781,372 bytes, both matching the baseline.
- **`Downloads\baptism` is untouched.** Its newest file is dated 2026-12-03 18:00 local time, before this work began. No other project was modified.
- **`main`** is still `0b735cb`.
- **RSVP is inactive and unmodified.** The form and the "Will you be joining us?" section are exactly as in the baseline, and nothing was wired to a backend.
- **No images were changed.** No photographs or illustrations were modified or added, and nothing generated, stock, face-swapped or synthetic was used. The hero and section images are still the template originals.
- **The View on Map buttons do not navigate.** I removed the `href` from both links in the page module and the SSR html. Framer's Link then renders a plain styled `<a>` with no href, target or onClick. The appearance is unchanged. No URL was invented.

### Map link locations, for adding real URLs later

| Card | Page module (`y6ZSYU…Dh-FeRnD.mjs`) | `index.html` |
|---|---|---|
| Holy Baptism (St. Thomas Church) | Link with nodeId `XJoam8ibS`, class `framer-5mnjvk`. Originally `l(ie,{href:\`https://www.google.com/maps\`,motionChild:!0,…`; now `l(ie,{motionChild:!0,…` | First `<a class="framer-text framer-styles-preset-119gaip" data-styles-preset="KLzZr1Rea">View on Map</a>` in the ceremony section |
| Reception & Lunch (Elite Hall) | Link with nodeId `bbfnr7FDf`, class `framer-9g0t93`, same pattern | Second such `<a>` in the ceremony section |

To restore a link, both files must be edited, or hydration will not match. In the module, put back `href:\`<url>\`,`. In the html, put back ` href="<url>" target="_blank" rel`.

## 6. Remaining issues

These are all known from the baseline. None was introduced by this work, and none is fixed, because fixes are out of scope.

1. **Desktop and tablet nav links reload the page.** The exported copier's click interceptor in `index.html` does this. The mobile menu works.
2. **`prefers-reduced-motion` is ignored.** This is the template's behaviour: the hero reveal and falling flowers still run.
3. **Two 404s exist in the baseline:** the Framer editor-bar request (`framer.com/edit?framerSiteId…`) and `favicon.ico`.
4. **The page loads slowly.** It takes 5–9 s with no cache in headless Edge, and the hero reveal finishes at about 9–13 s. The original measured the same.
5. **Some template content still needs real data or a later decision:**
   - the couple illustrations and venue photos;
   - the RSVP section wording and form;
   - the map URLs;
   - `og:url` / canonical, which still point to the template's `framer.app` URL;
   - the social share image.

## 7. Run the site locally

```powershell
cd C:\Users\joema\Downloads\george-baptism-working
```
```powershell
git checkout content/george-baptism-text
```
```powershell
node baseline-tools\serve.mjs . 4173
```
Then open http://localhost:4173/ in a browser. Allow about 10 s for the first load: the hero reveal is slow in the template.

**To re-run the tests (with the server running):**
```powershell
node baseline-tools\verify-step.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" http://localhost:4173/
```
```powershell
node baseline-tools\interactions.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" http://localhost:4173/
```

**To return to the pre-implementation state:**
```powershell
git checkout pre-text-implementation
```

---
Implementation stopped here, as instructed. No colour, image, animation, layout, RSVP, map or deployment changes were made. It is waiting for your review.
