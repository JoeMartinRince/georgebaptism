# Image replacement phase: builds the new image files from the three supplied photos and
# repoints index.html's local image paths (SSR srcset/src and the copier URL map values).
# The template image files, the page modules and the supplied photos are never modified.
# Only cropping, resizing, transparent padding / soft edge fade of the outer background, and format conversion.
# Usage: python -I baseline-tools/apply-images.py <repo> [--dry-run]
import sys, os
from PIL import Image, ImageFilter, ImageDraw

repo = sys.argv[1]; dry = "--dry-run" in sys.argv
IMG = os.path.join(repo, "assets", "framerusercontent.com", "images")
HTML = os.path.join(repo, "index.html")
SRC = {"george": "baby pics.jpeg", "church": "st thomas chruch.jpg", "hall": "elite sunstar convention centre.jpg"}

def load(k):
    return Image.open(os.path.join(repo, SRC[k])).convert("RGB")

def cover(im, ratio, cx=0.5, cy=0.5):
    w, h = im.size
    if w / h > ratio:
        nw = round(h * ratio); x = round((w - nw) * cx); return im.crop((x, 0, x + nw, h))
    nh = round(w / ratio); y = round((h - nh) * cy); return im.crop((0, y, w, y + nh))

def fade(im, margin=0.07):
    """Soft transparent fade over the outer background margin only (the subject is untouched)."""
    im = im.convert("RGBA"); w, h = im.size; m = round(min(w, h) * margin)
    mask = Image.new("L", (w, h), 0); ImageDraw.Draw(mask).rectangle((m, m, w - m, h - m), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(m / 2)); im.putalpha(mask); return im

def george_full(ratio):
    """Whole baby, head to toes: crop height y0..y1, pad the sides with transparency to reach the ratio."""
    g = load("george").crop((0, 105, 720, 1115)); w, h = g.size; nw = round(h * ratio)
    if nw > w:
        c = Image.new("RGB", (nw, h), g.getpixel((2, h // 2))); c.paste(g, ((nw - w) // 2, 0))
        a = Image.new("L", (nw, h), 0); a.paste(255, ((nw - w) // 2, 0, (nw - w) // 2 + w, h))
        c = c.convert("RGBA"); c.putalpha(a); return c, True
    return cover(g, ratio), False

# slot: (template base, new base, builder(ratio) -> image)
def hero(r):
    im, padded = george_full(r); base = fade(im.convert("RGB"), 0.06)
    if padded: base.putalpha(Image.composite(base.getchannel("A"), Image.new("L", im.size, 0), im.getchannel("A")))
    return base
SLOTS = [
    ("sJprMmDbxIDkWVgOugaQlwpTnU", "george-hero", hero),
    ("E5zYfkAueBi58JKCgwZ7nLqd44", "george-story-portrait", lambda r: fade(cover(load("george"), r, cy=0.22), 0.06)),
    ("hOogA1HdEM1KiE5kkH3xJp84BFg", "george-story-full", lambda r: fade(cover(load("george"), r, cy=0.45), 0.06)),
    ("JTp0WFz7UdctC8dZzp2pVZJZQ", "church-story", lambda r: cover(load("church"), r)),
    ("Q9wOGVh6ZdEf3Sy0aCbRF6FsSQ", "hall-story", lambda r: cover(load("hall"), r)),
    ("iemc19eMm3HIxgKBrgtoyW2788", "church-card", lambda r: cover(load("church"), r)),
    ("tgbFo0Cbqt8UptdSvpHaAoJoAQ", "hall-card", lambda r: cover(load("hall"), r)),
]
# Flower "swap images" (rings, hearts, cupid) -> the template's own petal illustrations.
SWAP = {"xNbmSwcnP9IjWYCdZR0DqhHVco.0v9cmqr.png": "O94NcjMPEMPIX0TS9vYNTIBuqYM.1itw9lj.png",
        "WqfBfYuZcCrOiS0p8wFBIYx3OG0.0w3bfto.png": "9FZDKeCZRCwlIHKdg03Gm1bpmXM.1itw9lj.png",
        "dgeKjmhgN3i1cToHPWPlJtDWdus.0y1yrps.png": "hSteancJZOw8jCmlH79QSad7o4.1itw9lj.png"}
EXPECT = {"sJprMmDbxIDkWVgOugaQlwpTnU": 5, "E5zYfkAueBi58JKCgwZ7nLqd44": 5, "hOogA1HdEM1KiE5kkH3xJp84BFg": 5,
          "JTp0WFz7UdctC8dZzp2pVZJZQ": 7, "Q9wOGVh6ZdEf3Sy0aCbRF6FsSQ": 7, "iemc19eMm3HIxgKBrgtoyW2788": 7, "tgbFo0Cbqt8UptdSvpHaAoJoAQ": 7}

html = open(HTML, encoding="utf-8", newline="").read(); orig = html; errors = []; outputs = []
for old, new, build in SLOTS:
    variants = sorted(f for f in os.listdir(IMG) if f.split(".")[0] == old)
    for f in variants:
        t = Image.open(os.path.join(IMG, f)); tw, th = t.size; _, suf, ext = f.split(".")
        im = build(tw / th).resize((tw, th), Image.LANCZOS)
        if ext == "webp" and t.mode == "RGB": im = im.convert("RGB")
        outputs.append((os.path.join(IMG, f"{new}.{suf}.{ext}"), im, f))
    a = f"assets/framerusercontent.com/images/{old}."; n = html.count(a)
    if n != EXPECT[old]: errors.append(f"{old}: expected {EXPECT[old]} refs, found {n}")
    html = html.replace(a, f"assets/framerusercontent.com/images/{new}.")
for old, new in SWAP.items():
    a = f'"assets/framerusercontent.com/images/{old}"'; n = html.count(a)
    if n != 1: errors.append(f"{old}: expected 1 ref, found {n}")
    html = html.replace(a, f'"assets/framerusercontent.com/images/{new}"')
for t in ["sJprMm", "E5zYfk", "hOogA1", "JTp0WF", "Q9wOGV", "iemc19", "tgbFo0"]:
    if f"assets/framerusercontent.com/images/{t}" in html: errors.append(f"{t} local ref left")
if html.count("<div") != orig.count("<div"): errors.append("div count changed")
for p, im, src in outputs: print(f"{os.path.basename(p):42s} {im.size[0]}x{im.size[1]} {im.mode}  (shape of {src})")
if errors: print("ABORT:", *errors, sep="\n  "); sys.exit(1)
if dry: print("Dry run OK, nothing written."); sys.exit(0)
for p, im, _ in outputs:
    if os.path.exists(p): print("ABORT: exists", p); sys.exit(1)
for p, im, _ in outputs:
    im.save(p, "WEBP", quality=88, method=6) if p.endswith(".webp") else im.save(p)
open(HTML, "w", encoding="utf-8", newline="").write(html)
print("Written.")
