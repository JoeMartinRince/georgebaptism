# Final content corrections report

- **Branch:** `content/george-baptism-text`
- **Commit:** "Apply final baptism invitation content corrections"
- **Deployment:** not deployed. The live site will change only after a push to GitHub `main`.

## Before editing

- **Git state:** branch `content/george-baptism-text`, working tree clean. HEAD `0ab8029` was identical to GitHub `main`.
- **Earlier approved work is intact:**
  - text phases and images (George hero, St. Thomas Church and Elite Hall cards);
  - Gallery and RSVP still removed;
  - favicon and OG image;
  - working map links;
  - the "Holy Mass and Baptism" hero wording.
- **Where the text lives:**

  | Text | `index.html` (SSR snapshot) | Page module | Search index | `shared-lib` (runtime metadata) |
  |---|---|---|---|---|
  | Invitation message | 1 | 1 | 1 | — |
  | Our Family sentence | 1 | 1 | 1 | — |
  | Description / og:description / twitter:description | 3 | — | 1 | 1 |

  - "Dr. Maria" appeared 11 times in total, in the three texts above.
  - The OG image artwork does not include the parents' names, so it needed no change.

## 1. "Dr." removed from Maria's name: done

- **Change:** "Dr. Maria & Matts" → "Maria & Matts" in all 11 places.
- **Method:** whole-sentence replacements with exact counts, not a global "Dr." replace. **Dr. P. D. Varghese keeps his title**, and a check in the step confirms it.
- **Where it now reads "Maria & Matts":**
  - the invitation message: "Maria & Matts joyfully invite you to share in the Holy Baptism of their beloved George…";
  - the Our Family sentence;
  - the page description and the Open Graph and Twitter share descriptions: "Maria & Matts invite you to the Holy Baptism of George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala.";
  - the search index and the runtime site description.

## 2. Grandparents' house names: done

The Our Family sentence now reads:

> George is the beloved son of Maria & Matts, and the cherished grandson of Mrs. Elizabeth Jojo & Col. Jojo Mathews, **Koipuram** and Late Mrs. Mini Varghese & Dr. P. D. Varghese, **Pananchikkal**.

- All titles and names are unchanged.
- The house names appear only in this sentence: once each in the HTML snapshot, page module and search index. They are not added to any other section.
- No residential addresses were added.

## 3. Best Complements credit: done

- **Text:** "Best Complements from Joseph Koipuram", exactly as requested.
- **Placement:** in the existing footer, as the last line under "George", the church line and the date. No new section.
- **Typography:** the footer's own style, identical to the church and date lines:
  - Cormorant Infant, 14 px, uppercase, letter-spacing 0.84 px;
  - muted taupe `rgb(151, 138, 128)`;
  - centred, with a maximum width of 300 px;
  - balanced wrapping, so it reads "BEST COMPLEMENTS / FROM JOSEPH KOIPURAM".
- **Spacing:** the footer's existing gap, 24 px on desktop and tablet and 12 px on mobile.
- **Animation:** the same scroll-in fade (rise 10 px) as the date, with the same 0.4 s delay.
- **Result:** readable, but clearly secondary to George's name (72 px) and the event details.

**How it was built.** In the page module it is a clone of the date's Framer block, with the same breakpoint overrides, appear effect, text preset and colour token. It uses the church-line class for the balanced 300 px width and has its own layer name, "credit". In the server HTML it sits in its own `ssr-variant` wrapper.

**Hydration fix during testing.** The first version put the credit inside the date's `ssr-variant` wrapper. The test suite caught a hydration mismatch (React #418/#422) on all viewports, and giving the credit its own wrapper fixed it.

## Files modified

| File | Change |
|---|---|
| `index.html` | Invitation message, Our Family sentence, 3 meta descriptions, footer credit (server snapshot) |
| `assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/y6ZSYUymxHaXEGQZQAdkJUU8Pwrj7YxmbhgV8rxKmXA.Dh-FeRnD.mjs` (page module) | Invitation message, Our Family sentence, footer credit block |
| `assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/searchIndex-q02POgHq65cG.json` | Message, Our Family sentence, description, credit entry |
| `assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/shared-lib.I8Ksv-Dq.mjs` | Runtime site description |
| `baseline-tools/apply-content.mjs` | New step 16: all edits are anchored with expected counts, with post-checks |
| `final-corrections-screens/` | Screenshots (new) |
| `final-content-corrections-report.md` | This report (new) |

## Testing (localhost, headless Edge, 1440×1024 / 1024×768 / 390×844)

**Text checks**

| Check | Result |
|---|---|
| "Maria & Matts" everywhere, no "Dr. Maria" in any page file | ✅ 0 left in the HTML, page module, search index and shared-lib |
| Dr. P. D. Varghese keeps "Dr." | ✅ |
| "Col. Jojo Mathews, Koipuram" | ✅ once in each of the HTML, page module and search index |
| "Dr. P. D. Varghese, Pananchikkal" | ✅ once in each |
| "Best Complements from Joseph Koipuram" in the footer | ✅ once in each, visible on all 3 viewports |
| No duplicate or outdated text | ✅ |

**Errors**
- React hydration errors: 0. Console errors and warnings: 0. Failed requests: 0. All on all three viewports.
- Horizontal overflow: none.

**Layout**

| Viewport | Footer height (before → after) | Page height (before → after) |
|---|---|---|
| Desktop | 215 → 264 px | 5311 → 5360 px |
| Tablet | 183 → 221 px | 5926 → 5963 px |
| Mobile | 168 → 217 px | 5206 → 5281 px |

- The footer grows only by the credit line. "George", the church line and the date keep their exact positions and sizes.
- Every footer line stays centred (offset 0).
- On mobile, the Our Family sentence wraps to one more line (6 lines). Everything below it moves down 27 px, which the nav "schedule" jump follows correctly.

**Interactions**
- The full suite matches the previous commit: hero letter reveal, G monogram centring, nav and mobile menu, schedule, FAQ open and close, both View on Map links opening Google Maps, falling flowers with mouse, Enter and Space catches, and the footer.
- One tablet flower catch missed in the first run. Flowers fall at random positions; two re-runs passed every catch on every viewport.

**Unchanged:** animations, layout, fonts, colours, the G monogram, the hero photograph, the venue images, the baptism and reception details, and the map links. Gallery and RSVP are still absent.

## Screenshots (`final-corrections-screens/`)

| File | Shows |
|---|---|
| `footer-before-desktop.png`, `footer-before-mobile.png` | Footer before the change |
| `footer-after-desktop.png`, `footer-after-tablet.png`, `footer-after-mobile.png` | Footer with the credit |
| `family-desktop.png`, `family-mobile.png` | Our Family sentence with Koipuram and Pananchikkal |
| `message-desktop.png`, `message-mobile.png` | Invitation message with "Maria & Matts" |

## Notes

- **"Complements":** the credit uses "Complements" exactly as supplied. The usual spelling for this phrase is "Best **Compliments**". It is a one-word change if wanted.
- **Old test logs:** `implementation-test-results/step10.json` and `section-removal-verify.json` still contain "Dr. Maria". They are logs of earlier test runs and were left as historical records. They are not part of the page.
- **Cached share previews:** when deployed, the new share description ("Maria & Matts…") appears only after platforms re-scrape. Use the Facebook Sharing Debugger's **Scrape Again**, which also covers WhatsApp and Instagram.
