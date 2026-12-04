# OG image and map links fix report

Branch `content/george-baptism-text`. Commit: "Fix OG image preview and venue map links".

**Not deployed.** The live site at https://georgebaptism.vercel.app/ still has the old metadata until you approve a deploy.

## 1. Root cause of the missing OG image

The image file was fine. The problem was the **address in the metadata**.

When the branding was added, the project had no production domain, so `og:url`, `og:image`, `og:image:secure_url` and `twitter:image` used the reserved placeholder `https://george-baptism.invalid/`. The plan was to replace it with `set-site-url.mjs` before deploying, but that step was skipped. So the live HTML tells Instagram to fetch the image from a host that cannot exist.

Production checks, run on 4 Dec 2026 against https://georgebaptism.vercel.app/ with the `facebookexternalhit/1.1` crawler user agent (Meta's crawler, used by Instagram, WhatsApp and Facebook):

| Check | Result |
|---|---|
| Initial HTML response | 200 `text/html`, served by Vercel. It is byte-identical to commit `4fe052d`, so it is not stale |
| `og:image` in the live HTML | `https://george-baptism.invalid/og-george-baptism.jpg` ❌ |
| Fetching that `og:image` URL | **Fails: "Could not resolve host: george-baptism.invalid"** ← root cause |
| Actual file at `https://georgebaptism.vercel.app/og-george-baptism.jpg` | **200**, `image/jpeg`, 84,705 bytes, no redirects ✅ |
| Image dimensions | **1200 × 630**, RGB JPEG ✅. Byte-identical to the approved `og-george-baptism.jpg` in the repo |
| Path and capitalisation | `/og-george-baptism.jpg`, all lower case, matches the file ✅ |
| Public access | Fetched with no cookies, auth or JavaScript. No Vercel deployment protection ✅ |
| Duplicate or conflicting OG tags | None. Each tag appears once ✅ |
| Title and description | Correct, which is why Instagram showed the text but not the image |

**Conclusion:** the approved artwork is valid and already deployed. Only the absolute URLs needed fixing. **No new OG image was created.**

## 2. Fix applied

Recorded as **step 14** in `baseline-tools/apply-content.mjs`. Every edit is anchored and checked against an expected count, with a dry run first.

**Share URLs.** `https://george-baptism.invalid/` → `https://georgebaptism.vercel.app/`, 4 times in `index.html` and 2 in the runtime site metadata (`shared-lib`, favicon and socialImage). The live HTML now has:

```html
<meta property="og:url" content="https://georgebaptism.vercel.app/">
<meta property="og:image" content="https://georgebaptism.vercel.app/og-george-baptism.jpg">
<meta property="og:image:secure_url" content="https://georgebaptism.vercel.app/og-george-baptism.jpg">
<meta name="twitter:image" content="https://georgebaptism.vercel.app/og-george-baptism.jpg">
```

**View on Map.**
- **Why they did nothing:** step 6 (the approved baptism card text) had removed the template's `href` from both buttons. That left them as styled `<a>` tags with no destination.
- **Fix:** each button's Framer `Link` now gets its Google Maps `href` with `openInNewTab` and `relValues:["noopener","noreferrer"]`.
- **Server HTML:** it renders the same `href`, `target="_blank"` and `rel="noopener noreferrer"`, matching what Framer's Link produces, so hydration matches exactly.
- **Unchanged:** the classes, text, style preset, size and position.

## 3. Verified OG image URL and HTTP response

`https://georgebaptism.vercel.app/og-george-baptism.jpg` returns:
- `HTTP/1.1 200 OK`
- `Content-Type: image/jpeg`
- `Content-Length: 84705`
- `Cache-Control: public, max-age=0, must-revalidate`
- no redirect, and 1200 × 630 px.

This is the production file, verified already. After deploy the metadata will point exactly at it.

## 4. Metadata validation (local build, initial HTML before any JS)

| Tag | Value |
|---|---|
| og:title / twitter:title | The Holy Baptism of George |
| og:description / twitter:description | Dr. Maria & Matts invite you to the Holy Baptism of George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala. |
| og:type | website |
| og:url | https://georgebaptism.vercel.app/ |
| og:image (+ secure_url) / twitter:image | https://georgebaptism.vercel.app/og-george-baptism.jpg |
| og:image:type / width / height | image/jpeg / 1200 / 630 |
| og:image:alt / twitter:image:alt | The Holy Baptism of George, Sunday, 3 January 2027, St. Thomas Church, Arunapuram, Pala |
| twitter:card | summary_large_image |

- No `.invalid` placeholder is left anywhere.
- No duplicate tags.
- The tags are in the served HTML; they do not depend on hydration.

## 5. Google Maps URLs

| Button | Destination |
|---|---|
| Holy Baptism card (11:30 AM), St. Thomas Church | https://www.google.com/maps/search/?api=1&query=St.+Thomas+Syro-Malabar+Church+Arunapuram+Pala+Kerala |
| Reception & Lunch card (12:45 PM), Elite Hall, Sunstar Convention Centre | https://www.google.com/maps/search/?api=1&query=Sunstar+Convention+Centre+Pala+Arunapuram+Kerala |

The visible card wording ("St. Thomas Church", "Elite Hall", "Sunstar Convention Centre, Arunapuram, Pala") is the approved text and was not changed.

## 6. Button testing (localhost, headless Edge, real input events)

Tested with `baseline-tools/click-maps.mjs` and `baseline-tools/interactions.mjs`. Raw results are in [og-maps-fix-screens/click-test-results.json](og-maps-fix-screens/click-test-results.json).

| Viewport | Input | Church button | Reception button | Page stays in place |
|---|---|---|---|---|
| Desktop 1440×1024 | mouse click | opens the church search in a new tab ✅ | opens the Sunstar search in a new tab ✅ | ✅ |
| Tablet 1024×768 | mouse click | ✅ | ✅ | ✅ |
| Mobile 390×844 | touch tap (touch emulation) | ✅ | ✅ | ✅ |
| Mobile 390×844 | mouse click | ✅ | ✅ | ✅ |

- **Rendering:** the server HTML and React's props hold the same `href`, `target="_blank"` and `rel="noopener noreferrer"` at all three sizes.
- **Appearance:** cursor pointer, 109×17 px, colour `rgb(45, 41, 38)`, the same as before.
- **Test note:** the first test run missed the church button because it clicked while the card was still sliding in. The test now waits for the animation to settle before clicking; the site itself was fine.

## 7. Rest of the site unchanged

- **Errors:** 0 hydration errors (#418/#422/#425), 0 console errors or warnings, 0 failed requests, at desktop, tablet and mobile.
- **Layout:** page heights 5311 / 5926 / 5206 px, the same as before. No horizontal overflow.
- **Interaction suite** (hero letters, G monogram centring, nav and mobile menu, schedule, FAQ open and close, falling flowers and catching, footer): results are identical to the previous commit apart from animation timing samples.
- **What changed:** the diff touches only the 4 share URLs, the 2 `<a>` tags and the 2 runtime metadata values. There are no design, wording, image, monogram or section changes, and Gallery and RSVP stay removed.

## 8. Screenshots

- [og-maps-fix-screens/desktop-venue-cards.png](og-maps-fix-screens/desktop-venue-cards.png): both venue cards with their View on Map buttons, desktop.
- [og-maps-fix-screens/mobile-church-card.png](og-maps-fix-screens/mobile-church-card.png): church card, mobile.
- [og-george-baptism.jpg](og-george-baptism.jpg): the OG image, unchanged.

## 9. After you approve the deploy, and caching limits

**Instagram is not fixed until this is deployed and the platforms re-fetch the page.** Local checks cannot prove that.

After deploying:
1. View the page source of https://georgebaptism.vercel.app/ and confirm that `og:image` is `https://georgebaptism.vercel.app/og-george-baptism.jpg`.
2. Open the **Facebook Sharing Debugger** (developers.facebook.com/tools/debug, Facebook login needed). Enter the URL and press **Scrape Again**, twice if the image is still missing. Instagram, WhatsApp and Messenger all use Meta's crawler and cache, so this is the main way to refresh them.
3. **Instagram** may keep the blank preview for that exact URL for some time even after a re-scrape. If it does, share `https://georgebaptism.vercel.app/?v=2`, which Meta treats as a new URL.
4. **WhatsApp:** previews already sent in a chat never change. New shares pick up the fix once the cache refreshes; `?v=2` works here too.
5. **Telegram:** send the URL to `@WebpageBot` to refresh it. **X:** a `?v=2` query forces a fresh fetch. **LinkedIn:** use Post Inspector.
6. Optionally, check it on a public OG preview checker such as opengraph.xyz.
