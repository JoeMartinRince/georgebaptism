# George baptism: content mapping (Phase 1, revision 2)

**Status:** Approved content direction. **No website files have been edited.** Implementation waits for your approval of this revision and of [`implementation-checklist.md`](implementation-checklist.md).
**Branch:** `content/george-baptism-mapping` (from `main` @ `0b735cb`).
**Scope:** text only, plus hiding 5 schedule items and 8 FAQ items. Images, colours, CSS, layout, animations, Framer runtime and component structure stay untouched. George's photograph is a later, separate phase. The RSVP form stays inactive until its destination is decided.

**Status markers**
- **APPROVED**: your wording or decision from the approval message.
- **CONFIRM**: carried over from revision 1 or newly drafted. It uses confirmed facts only, but you have not signed it off yet.
- **DECIDE**: a choice that only you can make.

---

## 0. Confirmed facts

| Item | Value |
|---|---|
| Baby | George |
| Event | Holy Baptism |
| Date | Sunday, 3 January 2027 |
| Church ceremony | 11:30 AM · St. Thomas Church, Arunapuram, Pala |
| Reception & Lunch | 12:45 PM · Elite Hall, Sunstar Convention Centre, Arunapuram, Pala |
| Parents | Dr. Maria & Matts |
| Paternal grandparents | Mrs. Elizabeth Jojo & Col. Jojo Mathews |
| Maternal grandparents | Late Mrs. Mini Varghese & Dr. P. D. Varghese |

**Not published:** the grandparents' house names and residential addresses (APPROVED). **Not invented anywhere:** godparents, other relatives, contact details, RSVP deadline, dress code, parking, transport, extra schedule items.

---

## 1. Where the text lives

| Short name | File | Role |
|---|---|---|
| **page** | `assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/y6ZSYUymxHaXEGQZQAdkJUU8Pwrj7YxmbhgV8rxKmXA.Dh-FeRnD.mjs` | Source of truth after hydration (when React takes over the page): all section text, `Names`, `FAQ`, counter, breakpoint overrides (`tcfpqura_` mobile, `XxbHIhLz6` tablet) |
| **nav** | `…/toplevel-deps.BHJFF_M1.mjs` | Nav labels and the `Letters` monogram |
| **shared** | `…/shared-lib.I8Ksv-Dq.mjs` | Page title, description, flower `aria-label` |
| **html** | `index.html` | First-paint snapshot. Must match what the page renders, or React reports a hydration mismatch and re-renders. Animated headings are stored one letter per span (§6). |
| **search** | `…/searchIndex-q02POgHq65cG.json` | Framer's site-search data. Not visible, but must stay consistent and valid JSON. |

Exact strings, counts and anchors for every replacement are in [`implementation-checklist.md`](implementation-checklist.md).

---

## 2. Approved mapping

### 2.1 Navigation and monogram

| Original | New | Status |
|---|---|---|
| `our story` | `our family` | APPROVED |
| `ceremony` · `schedule` · `questions` · `rsvp` | unchanged | APPROVED |
| Monogram `C & O` | a single centred `G` | APPROVED. The method needs your choice, see §5.2 (**DECIDE**) |

Labels stay lowercase in the source. The CSS shows them in capitals.

### 2.2 Hero

| Original | New | Status |
|---|---|---|
| `the weeding ceremony of` | `the holy baptism of` | APPROVED |
| `Charlotte` · `&` · `Oliver` | `George` · *(empty)* · *(empty)*. This is Option A, tested in §5.1. | APPROVED. Test passed |
| `rome` | `sunday` | APPROVED |
| `Aug` | `jan` | APPROVED (shown as JAN by the CSS) |
| `21` (counter counts 1 → 21) | `3` (counts 1 → 3) | APPROVED |
| `2027` | unchanged | APPROVED |
| `italy` | `pala` | APPROVED |

### 2.3 Message section

| Original | New | Status |
|---|---|---|
| `You’re Invited` | unchanged | — |
| `Together with our families we invite you to celebrate our wedding day` | `With grateful hearts, we invite you to celebrate the Holy Baptism of George` | APPROVED. The template's headings have no closing full stop, so none is added. Say if you want one. |
| `It would mean so much to have you beside us…` | `Dr. Maria & Matts joyfully invite you to share in the Holy Baptism of their beloved George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala. Please join the family for lunch afterwards at Elite Hall, Sunstar Convention Centre, Arunapuram, Pala.` | APPROVED |

### 2.4 Our Family (was "Our Story")

| Original | New | Status |
|---|---|---|
| `Our Story` (eyebrow) | `Our Family` | APPROVED |
| `A beautiful beginning to our forever` | `Surrounded by love and blessings` | APPROVED. No full stop, as above |
| `Some stories begin with a grand gesture…` | `George is the beloved child of Dr. Maria & Matts, and the cherished grandchild of Mrs. Elizabeth Jojo & Col. Jojo Mathews and Late Mrs. Mini Varghese & Dr. P. D. Varghese.` | **CONFIRM** (names exactly as supplied, no addresses; "child/grandchild" or "son/grandson") |

### 2.5 Ceremony section

| Original | New | Status |
|---|---|---|
| `The Wedding` (eyebrow) | `The Baptism` | **CONFIRM** |
| `A celebration in the heart of Rome` | `A celebration of faith in Pala` | **CONFIRM** |
| Card 1: `Ceremony` / `Villa Aurelia` / `4.00 pm` / `Largo di Porta San Pancrazio, Rome, Italy` | `Holy Baptism` / `St. Thomas Church` / `11:30 AM` / `Arunapuram, Pala` | APPROVED |
| Card 1 description: `Join us as we exchange our vows surrounded by timeless architecture…` | `Join us as George receives the Sacrament of Holy Baptism, welcomed into the family of faith.` | **CONFIRM** |
| Card 2: `Reception` / `The Garden Terrace` / `5.30 pm` / `Villa Aurelia, Rome, Italy` | `Reception & Lunch` / `Elite Hall` / `12:45 PM` / `Sunstar Convention Centre, Arunapuram, Pala` | APPROVED |
| Card 2 description: `Following the ceremony, we invite you to enjoy dinner, music…` | `Following the baptism, please join us for lunch as we celebrate this blessed day together.` | **CONFIRM** |
| `View on Map` ×2 (links to the generic `https://www.google.com/maps`) | unchanged for now. Real map links are still needed. | Open |

Card addresses follow the template's style, with no closing full stop (the footer address has one). The times use your format `11:30 AM` / `12:45 PM` instead of the template's `4.00 pm`.

### 2.6 Schedule: exactly two events

| Original | New | Status |
|---|---|---|
| `The Schedule` | unchanged | — |
| `Our Wedding Day` | `George’s Baptism Day` | **CONFIRM** |
| Item 1: `3:30 PM` · `Guest Arrival` · `Arrive, enjoy a welcome drink…` | `11:30 AM` · `Holy Baptism` · `The Sacrament of Holy Baptism at St. Thomas Church, Arunapuram, Pala.` | Time and title APPROVED, description **CONFIRM** |
| Item 2: `4:00 PM` · `Ceremony` · `Join us as we exchange our vows…` | `12:45 PM` · `Reception & Lunch` · `Lunch with family and friends at Elite Hall, Sunstar Convention Centre, Arunapuram, Pala.` | Time and title APPROVED, description **CONFIRM** |
| Items 3–7 (Aperitivo, Dinner & Toasts, First Dance, Celebration, Farewell) | **Hidden** (method in §4, tested) | APPROVED |

### 2.7 FAQ: exactly two questions

| Slot | New question → answer | Status |
|---|---|---|
| FAQ 1 (was `When should I RSVP?`) | `What time does the baptism begin?` → `The Holy Baptism begins at 11:30 AM at St. Thomas Church, Arunapuram, Pala.` | Questions APPROVED, answer wording **CONFIRM** |
| FAQ 2 (was `Can I bring a plus one?`) | `Where is the reception?` → `The Reception & Lunch begins at 12:45 PM at Elite Hall, Sunstar Convention Centre, Arunapuram, Pala.` | Questions APPROVED, answer wording **CONFIRM** |
| FAQ 3–10 | **Hidden** (method in §4, tested) | APPROVED |
| `Questions` heading | unchanged | — |

### 2.8 Footer

| Original | New | Status |
|---|---|---|
| `Charlotte` · `&` · `Oliver` | `George` · *(empty)* · *(empty)*. Tested, see §5.1. | APPROVED |
| `Largo di Porta San Pancrazio, Rome, Italy.` | `St. Thomas Church, Arunapuram, Pala.` | APPROVED |
| `27 august, 2027` | `3 january, 2027` (lowercase in the source like the original; check how it displays) | APPROVED |

### 2.9 Metadata and non-visible text

| Original | New | Status |
|---|---|---|
| Title `Amorette` | `The Holy Baptism of George` | **CONFIRM** |
| Description `An elegant wedding website…` | `Dr. Maria & Matts invite you to the Holy Baptism of George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala.` | **CONFIRM** |
| Flower `aria-label` `Catch bouquet` (screen readers) | `Catch a flower` | **CONFIRM** |
| `og:url`, `og:image`, image alt texts | unchanged until hosting and the image phase | Deferred |

### 2.10 Left exactly as they are

- **RSVP section:** form inactive, labels unchanged. Its submission target is decided later.
- **Images:** couple portraits, venue photos and the gallery stay until George's real photograph is supplied (no AI-generated or substitute images).
- **Template promotion:** "Free Remix" and the badge are a later phase.
- **Component defaults** (`Names` Charlotte/Oliver, `FAQ` "When should I RSVP?", `Letters` C/O) are never rendered because every instance sets its own text. They are left untouched to keep edits minimal.
- **Layer names** (`data-framer-name="Ceremony"`, `"Reception"`, etc.) are internal Framer identifiers, not visible text. **They must not be renamed.**

---

## 3. Invitation as it will read

> **THE HOLY BAPTISM OF** · **George** · SUNDAY · JAN **3** 2027 · PALA
>
> *You’re Invited*: **With grateful hearts, we invite you to celebrate the Holy Baptism of George**
> Dr. Maria & Matts joyfully invite you to share in the Holy Baptism of their beloved George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala. Please join the family for lunch afterwards at Elite Hall, Sunstar Convention Centre, Arunapuram, Pala.
>
> *Our Family*: **Surrounded by love and blessings**
> George is the beloved child of Dr. Maria & Matts, and the cherished grandchild of Mrs. Elizabeth Jojo & Col. Jojo Mathews and Late Mrs. Mini Varghese & Dr. P. D. Varghese.
>
> *The Baptism*: **A celebration of faith in Pala**
> **Holy Baptism** · St. Thomas Church · 11:30 AM · Arunapuram, Pala
> **Reception & Lunch** · Elite Hall · 12:45 PM · Sunstar Convention Centre, Arunapuram, Pala
>
> *The Schedule*: **George’s Baptism Day**: 11:30 AM Holy Baptism · 12:45 PM Reception & Lunch
>
> *Questions*: What time does the baptism begin? · Where is the reception?
>
> *Will you be joining us?* (RSVP, inactive)
>
> Footer: **George** · St. Thomas Church, Arunapuram, Pala. · 3 january, 2027

---

## 4. Hiding schedule items 3–7 and FAQ items 3–10 (tested in memory)

**How the original is built**
- The schedule items are 7 sibling `div` layers (`"1"`…`"7"`) inside `Content` (`framer-pjfsbj`), a vertical flex column with a fixed gap. Each item's own scroll-appear effects are self-contained. There is no timeline line or counter that depends on the number of items.
- The FAQ entries are 10 sibling `FAQ` component instances inside `Content` (`framer-135u6u7`), also a vertical flex column. Each instance has its own open/close state.

**Method: remove the unused sibling entries, in both places, and nothing else**
1. **page:** delete the 5 contiguous schedule item calls (`framer-dppvpa` … `framer-8tnlhl`) and the 8 contiguous FAQ instance calls (`Are children invited?` … `Is parking available?`). Cut from the comma before the first one to the closing bracket of the last one, using a bracket-matching script.
2. **html:** delete the matching snapshot nodes: 5 schedule `div`s, and 8 FAQ `<div class="ssr-variant">` wrappers.
3. **No CSS change.** No `display:none`, and no edits to the containers, the kept items, class names, appear IDs or breakpoints. The flex columns close up on their own.

**Why not hide with CSS?** It would add new CSS, leave hidden entries inside the scroll-effect observers, and keep wedding text in the snapshot. Removing them only in the page module and not in `index.html` would cause a hydration mismatch.

**Test result** (both changes served in memory, 1440 / 1024 / 390, with the original for comparison):

| Check | Result |
|---|---|
| Console / hydration | **0 errors, 0 mismatches** at all 3 sizes. The only messages are the 404s already in the baseline (editor bar, favicon). |
| Schedule | 2 items remain, each the same height as before (164 / 159 / 137 px). All 3 text layers fade in to opacity 1. The section shrinks from 2165 to 843 px on desktop, with even spacing down to Questions. |
| FAQ | 2 entries. Real-mouse open and close is identical to the original: desktop 60 → 146 → 60, tablet 56 → 141 → 56, mobile 51 → 191 → 51. Entry 2 opens independently. |
| Page | Shorter by about 2,000 px. Hero, flowers and other sections unchanged. |

Screenshots: `plan-test-screenshots/hidden-*-schedule.png`, `hidden-*-faq-open.png`.

---

## 5. Test results for the hero name and monogram

### 5.1 Option A: `George` alone (hero and footer). **Passed.**

Name 2 and `&` were set to empty text in memory; CSS and the `Names` component were not changed.

| Check | Desktop 1440 | Tablet 1024 | Mobile 390 |
|---|---|---|---|
| Console errors / hydration mismatches | none | none | none |
| Letter reveal (6 letters blur → sharp) | completes | completes | completes |
| "George" centre vs. column centre | 258 = 258 | 512 = 512 | 195 = 195 |
| Gap from eyebrow to name (original → A) | 24 → 24 | 12 → 12 | 24 → 24 |
| Gap from name to date block | n/a (side column) | 16 → 16 | 24 → 24 |
| Name block height | 130 → 65 | 115 → 58 | 101 → 50 |
| Footer "George" centre | 720 = 720 | 512 = 512 | 195 = 195 |

**Notes**
- On desktop, the name block stays vertically centred in the left column. On tablet and mobile, the hero text is bottom-anchored, so the eyebrow and name move down about 30–50 px. The space under the portrait grows slightly; the space down to the date block is unchanged.
- Empty name 2 and `&` collapse to zero height with no errors. The `&` entrance animation runs on an empty element, which is invisible and harmless.
- **One implementation detail found by the test:** the HTML snapshot for an empty name must keep an empty `<span style="white-space:nowrap"></span>`, because that is what React renders. Without it, React reports a hydration mismatch (error #418) and re-renders the whole page. With it, there are no errors. The checklist includes this.

Screenshots: `plan-test-screenshots/optionA-*-hero.png`, `footerA-*.png` (compare `footer-original-*.png`).

### 5.2 Monogram: a single centred `G`. **DECIDE.**

The `Letters` component is a row of three slots: `C` (right-aligned, left half) · `&` (small eyebrow text style, centred) · `O` (left-aligned, right half). Tested in memory, all with clean hydration:

| Option | Change | Result |
|---|---|---|
| M1 | `C` slot → `G`; `&` and `O` empty | Full-size, but **sits 19–25 px left of centre**. Fails "centred". |
| M2 | `C` and `O` empty; `&` slot → `G` | Exactly centred, but **in the small eyebrow style** (about 15 px wide instead of 38). Looks like a stray letter, not a monogram. |
| **M3 (recommended)** | As M2, plus the centred slot uses the template's **existing** large monogram text style (`framer-styles-preset-194cf46`, the one `C` and `O` use) instead of the small eyebrow style | **Exactly centred, full size** (38 px desktop / 33 tablet / 27 mobile), same colour and same position under the flourish. Header height unchanged (45 / 38 / 32 px). |

M3 adds no CSS, but it changes **which existing text style** one element uses. In the code that means swapping the element tag `p` → `h3` and its preset class and preset ID, in the nav module and in the two snapshot copies. That goes slightly beyond a text-only change, so it needs your explicit approval. If you don't want it, M2 is the fallback that only changes text.

Screenshot: `plan-test-screenshots/monogram-options-C&O-M1-M2-M3.png`. Left to right: original, M1, M2, M3. Top row desktop, bottom row mobile.

---

## 6. Sync rules (unchanged from revision 1, refined by the tests)

1. Edit only by exact, anchored string replacement, done by a reviewed script. Never reformat or re-minify. Never do a global search-and-replace on short words (`Ceremony`, `Reception`, `rome`, `21`), because the same strings are also layer names and CSS values.
2. Change the page module first, including every breakpoint override copy.
3. `index.html` must match what React renders:
   - plain strings are replaced in every `ssr-variant`;
   - animated headings are regenerated in the exact letter-span pattern:
     - each word is a `<span style="white-space:nowrap">`, with words separated by single spaces;
     - each character is a `<span style="display:inline-block;opacity:0.001;filter:blur(10px);transform:translateX(0px) translateY(10px) scale(1) rotate(0deg) skewX(0deg) skewY(0deg)">`, the only letter-span style in the file;
     - an empty animated text keeps an empty `nowrap` span.
4. Update the search index with the same strings, and remove the hidden items' strings from it. It must still parse as JSON.
5. Keep UTF-8 and the typographic `’`. Use `&amp;` in the HTML and a literal `&` in JS.
6. After each section, re-run the in-memory comparison and the console and hydration check (see the checklist).

---

## 7. Still open

1. Wording marked **CONFIRM** above (family paragraph, ceremony eyebrow, heading and descriptions, schedule heading and descriptions, FAQ answers, metadata, flower label).
2. Monogram method: **M3** or M2 (§5.2).
3. Map links for both venues. Until then the generic `View on Map` link stays.
4. RSVP destination (form stays inactive).
5. George's photograph (image phase).
6. The existing baseline bug: desktop/tablet nav links reload the page (the copier's click interceptor). This is a separate fix and not part of this text phase.

*Stop point: planning only. No website file has been modified.*
