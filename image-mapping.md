# Image replacement mapping: proposal for review

**Status:** nothing changed yet. Site files are identical to `f75d7cb` on `content/george-baptism-text`, and the approved text is intact.

## 1. Supplied photographs found (repo root, untracked)

| File | Size | Content | Notes |
|---|---|---|---|
| `baby pics.jpeg` | 720×1280 JPEG, 68 KB | George, full length, smiling, in a white christening outfit, on a soft watercolour paper background | **Looks like a watercolour-style portrait rather than a plain camera photo.** I will use it exactly as supplied (crop and resize only). Please confirm it is the image you want. Its soft paper edges blend well with the template's illustrated style. |
| `st thomas chruch.jpg` | 2535×1690 JPEG, 855 KB | St. Thomas Church, Arunapuram: white façade, cross, saint statue, palms | High resolution; crops cleanly |
| `elite sunstar convention centre.jpg` | 1335×676 JPEG, 133 KB | Elite Hall interior: arched lit ceiling, rows of chairs, centre aisle | **Low resolution and very wide (2:1).** It will look slightly soft in the large tablet card (696×486 px), and the far left and right edges are cropped off in a 4:3 frame. A larger photo would help if you have one. |

Crop previews of every proposed placement are in `image-mapping-previews/`; `_all.png` shows them together.

## 2. Inventory of every image the site uses

The same images render at all 3 viewports (30 `<img>` per viewport); mobile and tablet use smaller copies of the same files. There are no CSS background photos.

### Photographs and illustrations that carry wedding content

| # | Template file | Where it shows | Shows | Rendered size (D / T / M) |
|---|---|---|---|---|
| A | `sJprMmDbxIDkWVgOugaQlwpTnU` (1023×1330) | **Hero centre image** ("Retro image" component) | Bride and groom engraving | 331×430 / 222×289 / 259×337 |
| B1 | `JTp0WFz7UdctC8dZzp2pVZJZQ` (1536×1024) | **Our Family section**, collage image 1 | Couple reading on a sofa | 325×217 / 270×180 / 240×160 |
| B2 | `E5zYfkAueBi58JKCgwZ7nLqd44` (1208×1302) | Our Family collage, image 2 | Couple by a window | 201×217 / 167×180 / 148×160 |
| B3 | `hOogA1HdEM1KiE5kkH3xJp84BFg` (1024×1536) | Our Family collage, image 3 | Couple under an umbrella | 145×217 / 120×180 / 107×160 |
| B4 | `Q9wOGVh6ZdEf3Sy0aCbRF6FsSQ` (1536×1024) | Our Family collage, image 4 | Couple at a café table | 326×217 / 270×180 / 240×160 |
| C1 | `iemc19eMm3HIxgKBrgtoyW2788` (1448×1086) | **Baptism card 1** (Holy Baptism) | Italian villa ceremony setup | 436×304 / 696×486 / 250×174 |
| C2 | `tgbFo0Cbqt8UptdSvpHaAoJoAQ` (1448×1086) | **Baptism card 2** (Reception & Lunch) | Villa terrace wedding dinner | same as C1 |
| D | `xNbmSwcnP9IjWYCdZR0DqhHVco`, `WqfBfYuZcCrOiS0p8wFBIYx3OG0`, `dgeKjmhgN3i1cToHPWPlJtDWdus` | **Flower "swap images"**: when a guest catches a falling flower, it turns into one of these (verified by catching one) | Wedding rings, two hearts, Cupid with a bow | about 100 px |
| E | `L8bBWuQRCKQjOMBi2shHI0faE` (1200×630) | **Social share image** (`og:image` / `twitter:image`) | Tablet mock-up of the "Charlotte & Oliver" site | Not on the page; appears in WhatsApp and Facebook link previews |
| F | `6dSsLJOW7WXrFdL5W8fgfahpV4` (1024×1536) | Default image of the hero component's unused "Modern" variant | Bride and groom photograph | **Never rendered** (the page uses the "Retro" variant) |

### Purely decorative: keep unchanged

| Template file | Purpose |
|---|---|
| `Amx62Wo…`, `jYY9ArR…`, `GHeiyL8…`, `pNja7LT…` | Floral line-art corner frames (TL, TR, BL, BR) |
| `9FZDKeC…`, `O94NcjM…`, `hSteanc…` | Falling petal illustrations (the flower animation) |
| `wwuDzhr…` | Floral divider under every section heading |
| `9mgpkZk…` | Ornament above the monogram |
| `Bp9Jtqk…` | Curved lines around the hero date |
| `Jt1SFhJ…` | Paper texture behind the hero |
| `pGiXYoz…` (svg) | RSVP submit spinner mask |
| `3Czeg…`, `xg1VJ…`, `ulZ3d…`, `AodNe…`, `DwUrd…`, `7Kzi7…`, `YKSwR…`, `yVfRV…` | Framer "Buy template / All templates" marketing buttons. Never rendered on the page. |
| `SUT7D3J…` / `NNtPEIU…` | Favicon, a "C&O" monogram. **Not a photo, but the wrong initials.** I can't make a "G" favicon without creating new artwork, so it stays for a later phase unless you say otherwise. |

## 3. Proposed mapping

| Slot | Old | New | Crop |
|---|---|---|---|
| A: Hero centre | Bride and groom engraving | **George** | Whole baby, head to toes, at the slot's 1023:1330 shape. Only a little paper background is trimmed. |
| C1: Holy Baptism card | Villa ceremony | **St. Thomas Church** | 4:3, centred. Only trees and palms at the sides are trimmed; the cross, statue, façade and steps stay fully in frame. |
| C2: Reception & Lunch card | Villa dinner | **Elite Hall** | 4:3, centred on the aisle. The outer chair rows on the far left and right are trimmed. |
| B1–B4: Our Family collage | 4 couple engravings | **Needs your choice (see decision 1)** | |
| D: Flower swap images | Rings, hearts, Cupid | **Recommended:** point the 3 swap entries at the template's own petal illustrations. Catching still plays its animation, with no wedding symbols. | No new art |
| E: Share image | Charlotte & Oliver mock-up | **Needs your choice (see decision 3)** | |
| F: Unused "Modern" image | Bride and groom photo | **Recommended:** leave it. It never renders, and editing component defaults adds risk for no visible gain. | |

Image alt text would also change from the template's leftovers (e.g. "A vibrant pink peony flower…") to "George", "St. Thomas Church, Arunapuram, Pala" and "Elite Hall, Sunstar Convention Centre". The visible approved text stays as it is.

### Decisions needed

1. **Our Family collage (4 slots).**
   - **(a) Recommended:** George in the two portrait slots (B2 head-and-shoulders, B3 full length), church in B1, hall in B4. The collage becomes a small "George and his day" set.
   - **(b)** George in all 4 slots (different crops). This is repetitive.
   - **(c)** George in B2 and B3, and a plain paper texture in B1 and B4. This keeps the layout, but the two cards look empty.
2. **Flower catch images.** Swap to petals as recommended, or leave the rings, hearts and Cupid?
3. **Share image (link previews).**
   - **(a) Recommended:** the church photo cropped to 1200×630, which is sharp.
   - **(b)** George, cropped to 1200×630. This needs about 1.7× upscaling, so it would be soft.
   - **(c)** Leave it for now.
4. **George's image:** confirm the watercolour-style portrait is the right one.

## 4. How the change would be made (after approval)

- **Template image files stay untouched.** New images get new files in `assets/framerusercontent.com/images/`, in the same webp/png sizes the template uses (e.g. 512 / 1024 / full width), made only by cropping, resizing and format conversion. No retouching, enhancement or face edits.
- **References are swapped with anchored, counted replacements** in the page module, `index.html` (SSR `srcset` and the local URL map), the flower component and the meta tags, using the same dry-run and abort-on-mismatch approach as the text phase. No layout, CSS, animation, breakpoint or text changes.
- **Supplied originals stay as they are.** The three files in the repo root are never modified.
- **Testing:** hydration and console checks, broken-image requests, overflow, the full interaction suite, and screenshots at 1440×1024, 1024×768 and 390×844. Then one commit and `image-replacement-report.md`.
