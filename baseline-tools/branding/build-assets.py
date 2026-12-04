# Builds the favicon set and the OG JPEG from the Edge renders made by render.mjs.
#  - Traces the monogram G (Cormorant Infant, the site's monogram font) into a vector path for favicon.svg.
#  - Rasterises the same path for favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png and favicon.ico.
#  - Converts og-raw.png (1200x630) to og-george-baptism.jpg.
# Usage: python -I baseline-tools/branding/build-assets.py <renderDir> <siteRoot>
import sys, os
import numpy as np, cv2
from PIL import Image, ImageDraw

render, root = sys.argv[1], sys.argv[2]
IVORY, GOLD, INK = "#F6F0E4", "#C6AE82", "#3B322B"

# ---- trace the G -------------------------------------------------------------
g = cv2.imread(os.path.join(render, "glyph-raw.png"), cv2.IMREAD_GRAYSCALE)
_, bw = cv2.threshold(g, 128, 255, cv2.THRESH_BINARY_INV)
contours, hier = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
contours = [cv2.approxPolyDP(c, 0.45, True) for c in contours if cv2.contourArea(c) > 50]
pts = np.vstack([c.reshape(-1, 2) for c in contours]).astype(float)
x0, y0 = pts.min(0); x1, y1 = pts.max(0)

def placed(view, glyph_h):
    """Contours scaled so the G is glyph_h tall, centred in a view x view square."""
    s = glyph_h / (y1 - y0); w = (x1 - x0) * s
    ox, oy = (view - w) / 2 - x0 * s, (view - glyph_h) / 2 - y0 * s
    return [c.reshape(-1, 2) * s + (ox, oy) for c in contours]

# ---- favicon.svg (64-unit view) ----------------------------------------------
def svg_path(cs):
    return " ".join("M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in c) + " Z" for c in cs)
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
       f'<rect width="64" height="64" rx="12" fill="{IVORY}"/>'
       f'<rect x="3.6" y="3.6" width="56.8" height="56.8" rx="9.6" fill="none" stroke="{GOLD}" stroke-width="1.3"/>'
       f'<path fill="{INK}" fill-rule="evenodd" d="{svg_path(placed(64, 40))}"/></svg>')
open(os.path.join(root, "favicon.svg"), "w", encoding="utf-8").write(svg)

# ---- raster versions of the same design (8x supersampled) --------------------
def raster(size, rounded=True, ring=True, glyph_frac=40 / 64):
    S = 8; V = size * S; im = Image.new("RGBA", (V, V), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = round(V * 12 / 64) if rounded else 0
    d.rounded_rectangle((0, 0, V - 1, V - 1), r, fill=IVORY)
    if ring:
        k = V * 3.6 / 64; d.rounded_rectangle((k, k, V - 1 - k, V - 1 - k), round(V * 9.6 / 64) if rounded else round(V * 4 / 64), outline=GOLD, width=max(S, round(V * 1.3 / 64)))
    for c in placed(V, V * glyph_frac):
        d.polygon([tuple(p) for p in c], fill=INK)
    return im.resize((size, size), Image.LANCZOS)

raster(32).save(os.path.join(root, "favicon-32x32.png"))
# 16px: same design without the hairline ring (it would blur into the G), G slightly larger for legibility.
raster(16, ring=False, glyph_frac=46 / 64).save(os.path.join(root, "favicon-16x16.png"))
# Apple touch icon: opaque full square (iOS applies its own rounded mask).
raster(180, rounded=False).convert("RGB").save(os.path.join(root, "apple-touch-icon.png"))
ico16, ico32, ico48 = raster(16, ring=False, glyph_frac=46 / 64), raster(32), raster(48)
ico48.save(os.path.join(root, "favicon.ico"), format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[ico16, ico32])
# preview sheet for the report
prev = Image.new("RGB", (520, 220), "white"); x = 10
for im in [raster(180, rounded=False).convert("RGBA"), raster(64), raster(48), raster(32), ico16]:
    prev.paste(im, (x, (220 - im.size[1]) // 2), im); x += im.size[0] + 30
prev.save(os.path.join(render, "favicon-preview.png"))

# ---- OG JPEG -----------------------------------------------------------------
og = Image.open(os.path.join(render, "og-raw.png")).convert("RGB")
assert og.size == (1200, 630), og.size
og.save(os.path.join(root, "og-george-baptism.jpg"), "JPEG", quality=86, optimize=True, progressive=True)
for f in ["favicon.svg", "favicon.ico", "favicon-32x32.png", "favicon-16x16.png", "apple-touch-icon.png", "og-george-baptism.jpg"]:
    p = os.path.join(root, f); print(f"{f:24s} {os.path.getsize(p):>7d} bytes", Image.open(p).size if not f.endswith(".svg") else "")
print("svg points:", sum(len(c) for c in contours))
