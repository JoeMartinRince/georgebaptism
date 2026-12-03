# Amorette baseline report

**Date:** 3 December 2026
**Status:** Baseline recorded. **No template files were modified.** The baptism redesign has not started.

---

## 1. Source and working copy

| Item | Value |
|---|---|
| Source ZIP | `C:\Users\joema\Downloads\amorette-copy-site (2).zip` (left untouched) |
| ZIP size | 28,781,372 bytes |
| ZIP SHA-256 | `FEB958055C0C0C87B15428B4EA002B355D6858330640DA875A315AC9B4D7C7D2` |
| ZIP contents | 480 entries, 441 unique files. 39 file names appear twice, and every duplicate pair has identical content (CRC checked), so nothing was lost. |
| Working directory | `C:\Users\joema\Downloads\george-baptism-working` |
| Git | Branch `main`. Baseline commit `7a99d63` ("Baseline: untouched Amorette export…") holds all 441 original files. `core.longpaths=true` is set because one Framer file has a very long path. |
| Framer build | `Framer 1683339` (from `<meta name="generator">`) |

Items added after the baseline commit (none of them touch the template):

- `baseline-report.md`: this report.
- `baseline-screenshots/`: 21 screenshots and `cdp-run.json`.
- `baseline-tools/serve.mjs`: local static server.
- `baseline-tools/cdp-shots.mjs`: screenshot and reduced-motion runner.

## 2. How to run the site

The export must be served over HTTP **from the project root**, because the service worker registers at `/f2c-sw.js`. Opening `index.html` as a `file://` page breaks the service worker and the URL shim.

Recommended (Node 18+):

```powershell
node baseline-tools/serve.mjs . 4173
```

Then open http://localhost:4173/.

- `serve.mjs` sends correct MIME types for `.mjs`, `.woff2` and `.webp`, plus `Cache-Control: no-store` so edits are never served stale.
- Its test-only query flags (`?probe=1`, `?rm=1`, `?nointercept=1`) change the served HTML **in memory only**. They never write to disk, and a normal visit gets the file exactly as stored.

Not recommended: `python -m http.server`. It serves `.mjs` correctly but sends `.woff2` and `.webp` without a MIME type. That setup was not tested in a browser.

To re-take the screenshots (Edge headless, with the server running):

```powershell
node baseline-tools/cdp-shots.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" baseline-screenshots http://localhost:4173/
```

## 3. Load health

| Check | Result |
|---|---|
| Page loads over HTTP | ✅ Yes, at all three viewports |
| JavaScript exceptions | ✅ None at desktop, tablet or mobile (caught through the browser's debugging interface, `Runtime.exceptionThrown`) |
| Service worker | ✅ `f2c-sw.js` registered, `activated`, and controlling the page |
| Broken images | ✅ None (no `<img>` failed to load) |
| Correct breakpoint active | ✅ Desktop `72rtr7`, tablet `sk0lc2`, mobile `te23kn` |
| Console errors | ⚠️ One per load: **404** for `assets/framer.com/edit?framerSiteId=…&source=localhost…`. This is Framer's editor-bar iframe. It is hidden (`display:none`, 0×0) and has no visual effect, but it fires on every load. |
| Missing assets | ⚠️ `/favicon.ico` returns 404. The browser requests it automatically; the page itself declares PNG icons for light and dark mode, and both exist. |
| Framer-hosted URLs | 5 requests are still addressed to `framerusercontent.com` / `app.framerstatic.com`: the 3 flower PNGs, a hero ornament PNG and `chunk-RYY4FSEL.mjs`. All five have local copies in the URL map, and the browser reported them as served from cache with 0 bytes transferred. **Not tested:** a fully offline load to prove nothing reaches the network. |

## 4. Animation results

Legend: ✅ works (tested) · ⚠️ works with a caveat · ❌ does not work · — not applicable · ⏸ not tested

| Effect | Desktop 1440×1024 | Tablet 1024×768 | Mobile 390×844 | How it was tested |
|---|---|---|---|---|
| Hero entrance | ✅ 23 elements start hidden. At ~0.5s, 19–22 are partly visible; all are visible by ~2.7s. | ✅ Same timing; all visible at ~2.7s | ✅ 18 elements; all visible at ~2.6s | A recorder injected in memory samples opacity every 100–250ms from page load |
| Name text reveal (letter by letter, blur) | ✅ Visible letters go 0 → 15, one at a time, with blur clearing progressively | ✅ Same | ✅ Same | Sampled opacity and filter of each letter `span` in "Charlotte"/"Oliver" |
| Section title reveals (on view) | ✅ All 5 titles are hidden until scrolled into view, then revealed. The stagger was too fast to see at 250ms sampling. | ✅ Revealed on view; partial stagger seen (story 0→19→31 letters) | ✅ Revealed in visible stages (story 0→10→21→31, ceremony 0→12→22→28) | Scrolled to each section and counted visible letter spans |
| Scroll-in fades | ✅ Elements faded in: message 3, story 7, ceremony 12, schedule 9, FAQ 9, RSVP 3 | ✅ 3 / 7 / 5 / 7 / 7 / 2 | ✅ 3 / 4 / 7 / 11 / 9 / 2 | Opacity of animated elements compared before and 3s after scrolling to each section |
| Scroll-linked hero transform | ✅ Hero frame ("Retro") goes from scale 1 / opacity 1 to scale 0.7 / opacity 0 after scrolling | ✅ Same | ✅ Same | Computed transform and opacity at the top vs. after scrolling |
| Image reveal (story images) | ✅ Images tilt and fade with scroll: 3D tilt plus opacity ~0.36 → ~0.91 as the section comes in | ✅ Opacity 0.45 → 0.49 → 0.72 across scroll positions | ✅ Revealed one after another: 0.26 → 0.81/0.28/0.07 → 0.95/0.81/0.75 → 0.99/0.95/0.94 | Sampled transform and opacity at several scroll offsets |
| Hero day counter ("Animated Counter", configured 1 → 21 over 2s) | ⚠️ Value changes from "1" to "21", but no in-between numbers were captured | ⚠️ Same | ⚠️ Same | Sampled the "Date day" text every 100ms. The count-up is **not confirmed** as visible. |
| Rotating ring ("Conic") | — | — | — | **Audit correction:** this is the RSVP **Form button's Loading-state spinner**, not a decoration. It only appears while the form submits. ⏸ Not tested, because submitting would send data to Framer's form endpoint. |
| Falling flowers | ✅ 7 flowers, 14 CSS animations (`weddingFlowerFall` + `weddingFlowerRotate`) running | ✅ Same | ✅ Same | Counted `document.getAnimations()` and screenshots show petals |
| Catch with mouse/tap | ✅ The bouquet image swaps in, the `weddingFlowerCaughtRise` animation plays, then the flower respawns (7 remain) | ✅ Same (see note 1) | ✅ Same, with touch emulation on (see note 1) | A real click on a flower, then sampled animations and image sources |
| Catch with Enter | ✅ | ✅ | ✅ The first try was cut short after ~0.2s, apparently because that flower's fall loop ended and it respawned. The second try showed the full sequence. | Focused a flower (`tabindex=0`) and pressed Enter |
| Catch with Space | ✅ The page did not scroll | ✅ | ✅ | Focused a flower and pressed Space |
| FAQ open/close | ✅ Item height 60 → 146 → 60px; the answer becomes visible | ✅ 56 → 141 → 56px | ✅ 51 → 191 → 51px | Real clicks on "When should I RSVP?" |
| FAQ hover | ⚠️ Hovering switches the item to its hover variant, but the visual difference was not measured | ⏸ | — (no hover on touch) | Read the item's variant state while hovering |
| Top nav links (desktop/tablet) | ❌ **Clicking SCHEDULE reloads the page to `/` and stays at the top** | ❌ Same | — | Real click, then compared the URL, a marker set on the page and the scroll position |
| Mobile MENU | — | — | ✅ Opens a full-screen overlay with the 4 links | Real tap |
| Mobile menu links | — | — | ✅ SCHEDULE smooth-scrolls to `#schedule` with no reload, and the menu closes | Real tap |
| Header RSVP link | ⏸ Same `./` link as the nav, so expected to have the same bug | ⏸ | ❌ Reloads the page to `/` | Real tap (mobile) |
| Reduced motion | ❌ **Not honoured.** Elements still start hidden and animate; flowers keep falling. | ❌ Same | ❌ Same | Real reduced-motion media emulation through the browser's debugging interface (`Emulation.setEmulatedMedia`), plus a JavaScript-level check |

**Note 1.** Flowers re-mount every time they respawn, so their element references go stale before a click arrives. For the tablet and mobile mouse/tap tests, the flower animations were paused for a moment by test code, the flower's real on-screen position was clicked, and the animations were resumed. The click hit the intended flower element at both sizes.

### Root cause of the nav bug

Investigated without changing any files. Two things combine:

1. The server-rendered nav links have `href="./"` with **no section hash**. Framer's bundle defines them correctly (`toplevel-deps.BHJFF_M1.mjs`: `href:{hash:":bZcV2KukX",webPageId:"augiA20Il"}`, `smoothScroll:true`).
2. The site copier added a click interceptor: the **second inline `<script>` in `index.html`** (`document.addEventListener("click",…,true)` … `location.assign(u.href)`). It runs before Framer's router and turns every same-page link without a hash into a full reload.

**Diagnostic:** with that one script removed from the served HTML **in memory only** (`?nointercept=1`), clicking SCHEDULE smooth-scrolled to `#schedule` (section top at 82px) with no reload. The mobile-menu links already work because they are rendered client-side with real `#schedule` hashes, which the interceptor ignores.

### Why reduced motion is ignored

The inline appear runner is called with `false` for its reduced-motion argument (`…("data-framer-appear-id","__Appear_Animation_Transform__",false)`), and its script tag is marked `data-framer-appear-animation="no-preference"`. That reflects a Framer project setting. The falling-flower component (`shared-lib`) has no reduced-motion check at all.

## 5. Differences between desktop, tablet and mobile

- **Navigation.** Desktop and tablet show a centred monogram with 4 text links, plus a fixed RSVP button at the bottom. Mobile shows MENU / monogram / RSVP in the header; MENU opens a full-screen overlay.
- **Hero layout.** Desktop puts the names on the left, the date block on the right and the portrait in the centre. Tablet and mobile stack portrait, names, then date. Mobile has 18 animated hero elements; desktop and tablet have 23.
- **Tablet overlap (in the original template).** At 1024×768 the fixed RSVP button sits on top of the "ROME | ITALY" line, which reads "RO|RSVP|LY" (see `tablet-1024x768-1-hero.png`).
- **Title reveals.** The letter-by-letter and line-by-line stagger is clearly visible on mobile and only partly visible on tablet. On desktop it finished within one 250ms sample.
- **Story images.** On mobile they reveal one after another as you scroll; on desktop and tablet they move together.
- **Flowers.** Same count (7) and behaviour at all sizes. On mobile they overlap the content more, relative to the screen.

## 6. Screenshots

All screenshots were taken after a real 7-second wait (entrance finished), then after scrolling to each section and waiting 3.2 seconds.

| Section | Desktop 1440×1024 | Tablet 1024×768 | Mobile 390×844 |
|---|---|---|---|
| Hero | [desktop hero](baseline-screenshots/desktop-1440x1024-1-hero.png) | [tablet hero](baseline-screenshots/tablet-1024x768-1-hero.png) | [mobile hero](baseline-screenshots/mobile-390x844-1-hero.png) |
| Message | [desktop](baseline-screenshots/desktop-1440x1024-2-message.png) | [tablet](baseline-screenshots/tablet-1024x768-2-message.png) | [mobile](baseline-screenshots/mobile-390x844-2-message.png) |
| Story | [desktop](baseline-screenshots/desktop-1440x1024-3-story.png) | [tablet](baseline-screenshots/tablet-1024x768-3-story.png) | [mobile](baseline-screenshots/mobile-390x844-3-story.png) |
| Ceremony | [desktop](baseline-screenshots/desktop-1440x1024-4-ceremony.png) | [tablet](baseline-screenshots/tablet-1024x768-4-ceremony.png) | [mobile](baseline-screenshots/mobile-390x844-4-ceremony.png) |
| Schedule | [desktop](baseline-screenshots/desktop-1440x1024-5-schedule.png) | [tablet](baseline-screenshots/tablet-1024x768-5-schedule.png) | [mobile](baseline-screenshots/mobile-390x844-5-schedule.png) |
| FAQ | [desktop](baseline-screenshots/desktop-1440x1024-6-faq.png) | [tablet](baseline-screenshots/tablet-1024x768-6-faq.png) | [mobile](baseline-screenshots/mobile-390x844-6-faq.png) |
| RSVP | [desktop](baseline-screenshots/desktop-1440x1024-7-rsvp.png) | [tablet](baseline-screenshots/tablet-1024x768-7-rsvp.png) | [mobile](baseline-screenshots/mobile-390x844-7-rsvp.png) |

Desktop hero:

![Desktop hero](baseline-screenshots/desktop-1440x1024-1-hero.png)

Tablet hero:

![Tablet hero](baseline-screenshots/tablet-1024x768-1-hero.png)

Mobile hero:

![Mobile hero](baseline-screenshots/mobile-390x844-1-hero.png)

## 7. Unresolved issues

These are all in the original; none were fixed. Each needs your approval before anything changes.

1. **Nav and RSVP links reload the page instead of scrolling** on desktop and tablet (and the mobile header RSVP link). The cause is the copier's click-interceptor script, as described above. The smallest likely fix is to remove or narrow that one inline script.
2. **Reduced motion is not honoured** anywhere (Framer setting plus the flower component).
3. **Editor-bar 404** on every load (hidden iframe, cosmetic console error).
4. **`/favicon.ico` 404** (cosmetic).
5. **RSVP form submission not tested.** It probably posts to Framer's servers and will not work self-hosted. The Loading spinner ("Conic") is therefore also unverified.
6. **Hero counter count-up not confirmed.** The value goes 1 → 21, but no in-between numbers were captured.
7. **No fully offline test.** 5 requests still name Framer hosts but appear to be served locally.
8. **Tablet layout overlap** of the RSVP button and "ROME | ITALY" at 1024×768.
9. **Template text quirks** to handle during the redesign: "the weeding ceremony of" (typo), and the hero date says "Aug 21" while the footer says "27 August, 2027".
10. The Framer badge and "Free Remix" links are present in the DOM. They did not appear in any screenshot.

## 8. Test method notes

- **Browser:** the Claude desktop app's built-in browser, using real mouse clicks and key presses, with viewport emulation (touch emulation on at 390px). Screenshots and the reduced-motion check used Microsoft Edge headless through the browser's debugging interface (`baseline-tools/cdp-shots.mjs`).
- **Test-only injections** (timeline recorder, reduced-motion override, interceptor removal) were applied by the local server to the HTML **in memory**. `git status` confirms the template files are unchanged from commit `7a99d63`.
