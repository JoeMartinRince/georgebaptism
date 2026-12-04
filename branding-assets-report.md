# Branding assets report: favicon and social sharing preview

Branch `content/george-baptism-text`. Commit: "Add baptism favicon and social sharing image". **Not deployed.**

## 1. Favicon files created (site root)

| File | Size | Details |
|---|---|---|
| `favicon.svg` | 9,842 B | 64×64 view, vector. Ivory `#F6F0E4` rounded square, champagne-gold `#C6AE82` hairline ring, dark-neutral `#3B322B` G |
| `favicon.ico` | 5,253 B | contains 16, 32 and 48 px |
| `favicon-32x32.png` | 1,734 B | same design as the SVG |
| `favicon-16x16.png` | 739 B | no ring (it would blur into the letter at 16 px) and a slightly larger G, so it stays legible |
| `apple-touch-icon.png` | 8,969 B | 180×180, opaque RGB full square (iOS applies its own rounded mask) |

**The G:**
- It is the site's monogram typography: Cormorant Infant, weight 400, letter-spacing −0.03em, the same preset (`framer-styles-preset-194cf46`) as the nav monogram.
- It was rendered from the site's own bundled font file, then traced into a vector path for the SVG (736 points). Every raster is drawn from that same path, 8× supersampled.
- No new fonts or external assets were added.

Preview of all sizes: [branding-previews/favicon-sizes.png](branding-previews/favicon-sizes.png) (180 / 64 / 48 / 32 / 16 px).

## 2. Social sharing (OG) image

- **Location:** `og-george-baptism.jpg` at the site root, published at `<site>/og-george-baptism.jpg`.
- **Size:** exactly **1200 × 630**, JPEG (RGB, progressive, quality 86), **84,705 bytes**. That is well under the ~300 KB WhatsApp guideline.
- **Design** (all from the site's own Amorette assets):
  - the paper texture, the four floral corner ornaments and the floral divider;
  - a double frame in champagne gold and powder blue, with a soft powder-blue glow behind George;
  - a small gold cross;
  - Cormorant Infant typography in the site's ink `#2d2926`, warm grey and gold.
- **Text:** "THE HOLY BAPTISM OF" / "George" / "SUNDAY, 3 JANUARY 2027" / "ST. THOMAS CHURCH, ARUNAPURAM, PALA".
- **Small-size check:** [branding-previews/og-sizes.png](branding-previews/og-sizes.png) shows the image at full size, 400 px wide, as a centre square crop (some apps crop to square), and as a 120 px thumbnail.
  - The name and date stay readable at 400 px.
  - The square crop keeps George and the name.

## 3. Photograph used

- **Source:** `baby pics.jpeg`, George's supplied photograph. It is the same one already used in the hero.
- **Treatment:** crop and scale, plus a soft radial edge fade into the ivory background. Nothing else.
- **Not done:** no retouching, colour change, face enhancement, generation or substitution. George's features, skin tone, expression and identity are unchanged.

## 4. Metadata updated (`index.html` `<head>`, in the initial HTML, not injected by JS)

**Favicon links.** The 2 old Amorette favicon links (light and dark variant on framerusercontent) were replaced with:
```html
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="favicon-32x32.png" type="image/png" sizes="32x32">
<link rel="icon" href="favicon-16x16.png" type="image/png" sizes="16x16">
<link rel="apple-touch-icon" href="apple-touch-icon.png" sizes="180x180">
```

**Share tags.** Each tag appears exactly once. There are no duplicates and no old wedding image tags.

| Tag | Value |
|---|---|
| `<title>`, `og:title`, `twitter:title` | The Holy Baptism of George |
| `description`, `og:description`, `twitter:description` | Dr. Maria & Matts invite you to the Holy Baptism of George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala. |
| `og:type` | website |
| `og:url` | `https://george-baptism.invalid/` **(placeholder, see §5)** |
| `og:image`, `og:image:secure_url`, `twitter:image` | `https://george-baptism.invalid/og-george-baptism.jpg` |
| `og:image:type` / `width` / `height` | image/jpeg / 1200 / 630 |
| `og:image:alt`, `twitter:image:alt` | The Holy Baptism of George, Sunday, 3 January 2027, St. Thomas Church, Arunapuram, Pala |
| `twitter:card` | summary_large_image |

**Also cleaned up:**
- **Copier URL map:** removed the 5 entries that pointed at the old template favicon and social images (the `L8bB…`, `SUT7D…` and `NNtPE…` files). No reference to the old wedding social image or favicon remains in the HTML.
- **Runtime site metadata** (`shared-lib.I8Ksv-Dq.mjs`, function `F()`): `favicon` and `socialImage` now point to the new files. Framer's page metadata uses only the title and description from there, so this keeps the data consistent and does not change rendering.
- All edits are recorded as step 13 in `baseline-tools/apply-content.mjs`. Each one is anchored, and the expected replacement counts are checked.

## 5. Production URL: placeholder until you deploy

The project has **no production domain configured**. The only site URL in the export was the template's `joyous-employee-115604.framer.app` address, which belongs to the original Amorette template and is not George's site. Following "do not invent a domain", I used:

- the reserved placeholder `https://george-baptism.invalid/` (the `.invalid` TLD can never resolve, so it can't point at someone else's site);
- a one-step swap script for when the real address is known.

Before deploying, run it once from the project root (add `--dry-run` first to preview):

```
node baseline-tools/branding/set-site-url.mjs https://your-real-domain/
```

The script replaces exactly 4 occurrences in `index.html` (og:url, og:image, og:image:secure_url, twitter:image) and 2 in shared-lib. If the counts differ, it aborts without writing. Its dry run has been checked and works.

**Why absolute URLs matter:** WhatsApp, Facebook and others need absolute HTTPS image URLs, so the share preview will not show an image until the placeholder is replaced and the site is live.

## 6. Validation results

### Verified locally (localhost preview server and headless Edge)

| Check | Result |
|---|---|
| All 6 files served | ✅ 200 with correct content types: `image/x-icon`, `image/svg+xml`, `image/png`, `image/jpeg` |
| Favicon shows in the browser tab | ✅ Desktop load requests `favicon.svg` → 200. No favicon 404s; the test now also flags any favicon 404 |
| Apple touch icon | ✅ 180×180 PNG, opaque, valid |
| OG image | ✅ Exactly 1200×630 JPEG, 85 KB, readable at small sizes |
| Metadata in the initial HTML | ✅ All tags present in the served HTML before any JS runs, and still identical after Framer hydrates |
| No duplicate or conflicting tags | ✅ Each og/twitter/description tag appears once. The old favicon and social image references are gone |
| No broken references | ✅ 0 HTTP errors and 0 failed requests at 1440, 1024 and 390 px |
| No JS or hydration errors | ✅ 0 hydration issues (#418/#422/#425), 0 console errors or warnings |
| Site unchanged | ✅ See §8 |

### Not yet verifiable: needs the live site

These checks cannot pass before the site is deployed and the real URL is set:
- the real WhatsApp, Facebook or Telegram preview card;
- fetching the OG image from its public HTTPS URL;
- the Facebook Sharing Debugger and other online validators.

`branding-previews/simulated-chat-preview.png` is a **local mock-up** of how the card is expected to look. It is **not** a real WhatsApp render.

After deploying:
1. Open `https://your-real-domain/og-george-baptism.jpg` in a browser. It must load without a login.
2. Paste the URL into the Facebook Sharing Debugger (developers.facebook.com/tools/debug) and press **Scrape Again**. WhatsApp uses the same scraper (Meta's), so this is the best check for WhatsApp too.
3. Optionally, check it at opengraph.xyz or a similar preview checker.
4. Send the link to yourself on WhatsApp.

### Refreshing cached previews

- **WhatsApp** caches a preview per URL, sometimes for days.
  - Running **Scrape Again** in the Facebook Sharing Debugger usually refreshes it.
  - Otherwise share a slightly different URL, e.g. `https://your-real-domain/?v=2`.
  - Previews already sent in a chat never update.
- **Facebook / Messenger / Instagram DMs:** Sharing Debugger → Scrape Again.
- **Telegram:** send the link to `@WebpageBot` to refresh it.
- **X / Twitter:** re-fetches on its own within about a week. A `?v=2` query forces it sooner.
- **LinkedIn:** Post Inspector (linkedin.com/post-inspector).

## 7. Screenshots and previews

| File | Shows |
|---|---|
| [branding-previews/favicon-sizes.png](branding-previews/favicon-sizes.png) | Favicon at 180, 64, 48, 32 and 16 px |
| [branding-previews/og-sizes.png](branding-previews/og-sizes.png) | OG image at full size, at 400 px, as a square crop, and at 120 px |
| [branding-previews/simulated-chat-preview.png](branding-previews/simulated-chat-preview.png) | Local mock of a chat link card (not a real WhatsApp render) |
| [og-george-baptism.jpg](og-george-baptism.jpg) | The actual OG image |

## 8. Framer design and animations intact

- **Only the head and metadata changed.**
  - The `<body>` markup and every `<style>` block of `index.html` are byte-identical to the previous commit (`f506905`).
  - In shared-lib, only the 2 metadata values changed.
- **Verification run** at 1440×1024, 1024×768 and 390×844:
  - page heights 5311 / 5926 / 5206 px, the same as before;
  - no horizontal overflow;
  - 0 console, network or hydration errors.
- **Interaction run:** all pass.
  - hero letter reveal and nav G monogram (centred);
  - navigation links;
  - schedule;
  - FAQ open and close;
  - falling flowers (14) and flower catch ×3;
  - footer.
- **Unchanged:** the nav G monogram, hero and venue photographs, wording, layout and animations. The Framer runtime was not replaced, and Gallery and RSVP were not reintroduced.

## 9. How the assets were built (reproducible)

All the tooling is in `baseline-tools/branding/`:

| File | Purpose |
|---|---|
| `compose.html` | Compositor page. `?mode=og` builds the share image; `?mode=glyph` renders the G for tracing |
| `render.mjs` | Renders both in headless Edge at exact pixel sizes |
| `build-assets.py` | Traces the G and writes the SVG, PNG and ICO files and the JPEG |
| `set-site-url.mjs` | Swaps the placeholder URL for the production URL |
