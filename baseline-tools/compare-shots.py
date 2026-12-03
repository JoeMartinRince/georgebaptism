# Builds before/after side-by-side images: baseline-screenshots/ vs after-screenshots/ -> compare-screenshots/.
# Usage: python -I baseline-tools/compare-shots.py <repo>
import sys, os
from PIL import Image, ImageDraw
repo = sys.argv[1]
b = os.path.join(repo, "baseline-screenshots"); a = os.path.join(repo, "after-screenshots"); o = os.path.join(repo, "compare-screenshots")
os.makedirs(o, exist_ok=True)
secs = ["hero:top","message:message","story:story","ceremony:ceremony","schedule:schedule","faq:faq","rsvp:rsvp"]
for vp, size in [("desktop","1440x1024"),("tablet","1024x768"),("mobile","390x844")]:
    for i,(bn,an) in enumerate(s.split(":") for s in secs):
        L = Image.open(os.path.join(b, f"{vp}-{size}-{i+1}-{bn}.png")).convert("RGB")
        R = Image.open(os.path.join(a, f"after-{vp}-{an}.png")).convert("RGB")
        W = L.width + R.width + 20; H = max(L.height, R.height) + 40
        c = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(c)
        d.text((10, 12), "BEFORE (baseline)", fill="black"); d.text((L.width + 30, 12), "AFTER (George)", fill="black")
        c.paste(L, (0, 40)); c.paste(R, (L.width + 20, 40))
        if vp != "mobile": c = c.resize((c.width // 2, c.height // 2))
        c.save(os.path.join(o, f"{vp}-{i+1}-{bn}.png"), optimize=True)
print("ok")
