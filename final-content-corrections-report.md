# Final content corrections report

Branch `content/george-baptism-text`. **Not deployed, not pushed.** The live site is still at `0ab8029`.

## 0. How this task found the working tree

| | State on 7 Dec 2026 |
|---|---|
| HEAD | `07c8a09` "Apply final baptism invitation content corrections". This commit came from the earlier, discarded attempt and was never pushed |
| Site files | Already contained that attempt's three text corrections. The conversation rewind restored only `baseline-tools/apply-content.mjs` (it dropped the step-16 record) and deleted the old copy of this report |
| Images | **No image file and no image reference changed** in `07c8a09` or in the working tree, compared with `0ab8029`, the approved and deployed version. Details in §3 |

- **No rollback:** nothing was checked out, restored, reset or reverted.
- **Text corrections:** inspected string by string against `0ab8029`. They are exactly the three approved corrections and nothing else, so they were kept as they are.
- **This commit:** puts the step-16 record back into `apply-content.mjs` (copied verbatim from `07c8a09`, with one whitespace fix) and adds this report.

## 1. The three text changes

| # | Change | Where |
|---|---|---|
| 1 | `Dr. Maria & Matts` → `Maria & Matts` | the invitation message; the Our Family sentence; `description`, `og:description` and `twitter:description`; the runtime site description; the search index. **6 places**, 0 "Dr. Maria" left |
| 1 | `Dr. P. D. Varghese` | **kept exactly**, once in each of html, page and search |
| 2 | `Mrs. Elizabeth Jojo & Col. Jojo Mathews` → `…Col. Jojo Mathews, Koipuram` | Our Family sentence (html, page and search, once each) |
| 2 | `Late Mrs. Mini Varghese & Dr. P. D. Varghese` → `…Dr. P. D. Varghese, Pananchikkal` | Our Family sentence (html, page and search, once each) |
| 3 | `Best Complements from Joseph Koipuram` | footer, directly under "3 january, 2027" (html, page and search, once each) |

The full Our Family sentence is now: "George is the beloved son of Maria & Matts, and the cherished grandson of Mrs. Elizabeth Jojo & Col. Jojo Mathews, Koipuram and Late Mrs. Mini Varghese & Dr. P. D. Varghese, Pananchikkal."

**How the footer credit is built:**
- It is one more text element in the existing footer column. It is a copy of the date element: same text style preset `fkIELRtmd`, same colour token `rgb(151, 138, 128)`, same fade-up appear effect.
- It uses the footer address block's existing class `framer-1ib0qp9` (300 px width, the same wrapping as the address).
- **No CSS rule was added or changed**, and there is no new section.
- In the server-rendered HTML, it sits in its own `ssr-variant` wrapper, the same way Framer renders the date, so it hydrates without a mismatch.

## 2. Files modified (vs `0ab8029`)

| File | What changed |
|---|---|
| `index.html` | 3 description meta tags, the invitation message `<p>`, the Our Family `<h5>`, plus one inserted footer credit element. The `<style>` blocks are byte-identical |
| `assets/…/y6ZSYUymxHaXEGQZQAdkJUU8Pwrj7YxmbhgV8rxKmXA.Dh-FeRnD.mjs` (page module) | the invitation message string, the Our Family string, and one footer credit element |
| `assets/…/searchIndex-q02POgHq65cG.json` | the same strings (valid JSON) |
| `assets/…/shared-lib.I8Ksv-Dq.mjs` | the site `description` string only |
| `baseline-tools/apply-content.mjs` | step-16 record (tooling, not served) |
| `final-content-corrections-report.md` | this report |

**Not modified:**
- any image file;
- any image URL or reference;
- CSS;
- the Framer runtime (`framer.*.mjs`);
- the navigation module;
- the hero section;
- breakpoints;
- any other section.

## 3. Hero image lock: before and after

The values were recorded before any work, re-checked after testing, and compared with `0ab8029`:

| Item | Before | After | `0ab8029` |
|---|---|---|---|
| `george-hero.0edyc9c.webp` SHA-256 | `822164e4aead1bc9043deee63dc78b44532a609d728e2e0b7c2507b38073aac9` | same | same (git blob `7f28230817ed…`) |
| `george-hero.1pcliqv.webp` SHA-256 | `822164e4aead1bc9043deee63dc78b44532a609d728e2e0b7c2507b38073aac9` | same | same (git blob `7f28230817ed…`) |
| Hero `<img>` tag in `index.html` (SHA-256 of the tag) | `cceb5d935f97d092…` | same | same |
| URL-map entries for `/images/sJprMmDbxIDkWVgOugaQlwpTnU.webp` → `george-hero.*` | `2357f5a2bdbb199a…` | same | same |
| Page-module hero reference (`sJprMmDbxIDkWVgOugaQlwpTnU`) | `ea65bbbe47db8ee5…` | same | same |

**The template's original hero is not restored.**
- The template's own hero files `sJprMmDbxIDkWVgOugaQlwpTnU.0edyc9c/.1pcliqv.webp` (SHA-256 `44612696…`) are still on disk, as they have been since the baseline export.
- **No page references them.** The only `sJprMm…` string in `index.html` is the URL-map key, and it points to `george-hero.*`.

**What the browser shows:** headless Edge renders `george-hero.1pcliqv.webp` in the hero on desktop and mobile. That is George's photograph, the same picture approved in `da5dfce`.

**Image files overall:** `git diff 0ab8029` lists **0 changed image files** in the site.

## 4. Testing (localhost, headless Edge)

| Check | Result |
|---|---|
| React hydration errors (#418/#422/#425) | **0** at 1440, 1024 and 390 px |
| Console errors or warnings, failed requests | **0** |
| Horizontal overflow | 0 / 0 / 0 |
| Hero image | George photo rendered and loaded on desktop and mobile |
| "Maria & Matts" without Dr. | ✅ invitation message, Our Family, all three description tags |
| "Dr. P. D. Varghese" keeps Dr. | ✅ |
| Koipuram and Pananchikkal | ✅ visible in the Our Family sentence, desktop and mobile |
| Footer credit | ✅ visible after its fade-up (opacity 1). Same font, size, letter spacing, uppercase and colour as the footer date. Centred, 300 px column, wraps to 2 lines like the address |
| Interaction suite | hero letters, centred G monogram, nav and mobile menu, schedule, FAQ open and close, flowers and catching, footer, both View on Map links: **all pass** |
| Page height | desktop 5311 → 5360, tablet 5926 → 5963, mobile 5206 → 5281 px. This comes only from the longer Our Family sentence and the new footer line |

Screenshots of the hero, Our Family and footer at desktop and mobile were checked during testing. They are not committed, to keep this commit text-only.

## 5. Notes

- "Best **Complements**" is used exactly as requested. The usual spelling for this phrase is "Compliments", if you want to change it.
- The share preview description (`og:description`) now reads "Maria & Matts invite you…". WhatsApp, Instagram and Facebook may keep showing the old cached text until a re-scrape (Facebook Sharing Debugger → Scrape Again) after deploy.
- There are now two commits with this title:
  - `07c8a09`: the site text changes, from the earlier attempt;
  - this commit: the report and tooling record.

  Neither is pushed.
