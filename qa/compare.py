"""Side-by-side before/after composites for review. Usage: python3 qa/compare.py"""
from PIL import Image, ImageDraw, ImageFont
import os
Q = "/workspace/alajo-chip/qa"
OUT = f"{Q}/compare"
os.makedirs(OUT, exist_ok=True)
try:
    FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 28)
except Exception:
    FONT = ImageFont.load_default()

def load(p, w, max_h=None):
    if not p or not os.path.exists(p):
        im = Image.new("RGB", (w, int(w * 1.6)), (40, 36, 33))
        d = ImageDraw.Draw(im); d.text((30, 40), "Did not exist before", fill=(230, 220, 210), font=FONT)
        return im
    im = Image.open(p).convert("RGB")
    im = im.resize((w, int(im.height * w / im.width)))
    if max_h and im.height > max_h: im = im.crop((0, 0, w, max_h))
    return im

def wrap(d, text, w):
    lines, cur = [], ""
    for word in text.split():
        t = (cur + " " + word).strip()
        if d.textlength(t, font=FONT) <= w: cur = t
        else: lines.append(cur); cur = word
    return lines + ([cur] if cur else [])

def compose(name, panels, w=600, max_h=None):
    ims = [(label, load(p, w, max_h)) for label, p in panels]
    probe = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    head = 20 + 36 * max(len(wrap(probe, l, w)) for l, _ in ims) + 14
    h = max(i.height for _, i in ims) + head
    canvas = Image.new("RGB", (len(ims) * (w + 30) + 30, h + 30), (245, 240, 233))
    d = ImageDraw.Draw(canvas)
    x = 30
    for label, im in ims:
        for k, ln in enumerate(wrap(d, label, w)): d.text((x, 20 + 36 * k), ln, fill=(30, 23, 18), font=FONT)
        canvas.paste(im, (x, head)); x += w + 30
    canvas.save(f"{OUT}/{name}.png", optimize=True)
    print("wrote", f"{OUT}/{name}.png", canvas.size)

B, A = f"{Q}/before", f"{Q}/after"
compose("onboarding-390-dark", [("Before: step 2, 390 dark", f"{B}/onboarding-step2-390-dark-view.png"), ("After: step 2, 390 dark", f"{A}/web/onboarding-step2-390-dark-view.png")], 420)
compose("onboarding-360x640", [("Before: step 2, 360x640", f"{B}/onboarding-step2-360-light-view.png"), ("After: step 2, 360x640", f"{A}/web/onboarding-step2-360-light-view.png"), ("After: step 4, 360x640", f"{A}/web/onboarding-step4-360-dark-view.png")], 400)
compose("home-390", [("Before: home, 390", f"{B}/app-390-dark-view.png"), ("After: home, 390 dark", f"{A}/web/app-390-dark-view.png"), ("After: home, 390 light", f"{A}/web/app-390-light-view.png")], 420)
compose("home-1280", [("Before: home, 1280", f"{B}/app-1280-light-view.png"), ("After: home, 1280", f"{A}/web/app-1280-light-view.png")], 900)
compose("landing-1280", [("Before: landing, 1280", f"{B}/landing-1280-light.png"), ("After: landing, 1280", f"{A}/landing/landing-1280-light.png")], 640, 4200)
compose("landing-390", [("Before: landing, 390", f"{B}/landing-390-dark.png"), ("After: landing, 390", f"{A}/landing/landing-390-dark.png")], 390, 5200)
compose("team", [("Before", None), ("After: team, 1280 light", f"{A}/landing/team-1280-light-view.png"), ("After: team, 390 dark", f"{A}/landing/team-390-dark-view.png")], 600)
compose("theme", [("Before: no switcher", f"{B}/app-390-light-view.png"), ("After: Settings, light", f"{A}/web/settings-390-light-view.png"), ("After: Settings, dark", f"{A}/web/settings-390-dark-view.png"), ("After: More (Products)", f"{A}/web/more-390-dark-view.png")], 420)
compose("docs", [("Docs 1280", f"{A}/docs/contracts-1280-dark-view.png"), ("Docs 390", f"{A}/docs/how-it-works-390-dark-view.png")], 760)
M = "0xa1a1000000000000000000000000000000000b05"
compose("bond-cover", [("Before: bond fixed at 1 share", f"{B}/circles-390-light-view.png"), ("After: create sheet, bond picker", f"{Q}/after/new/circles?start=1-390-light.png"), ("After: circle, bonds and cover", f"{A}/web/circle_1-1280-light.png")], 520, 2600)
# viewport frames at 390 (real scroll positions, not full-page captures), from qa/scrollshots.py
def stack(name, files):
    ims = [Image.open(f).convert("RGB") for f in files]
    ims = [i.resize((390, int(i.height * 390 / i.width))) for i in ims]
    out = Image.new("RGB", (390, sum(i.height for i in ims) + 16 * (len(ims) - 1)), (245, 240, 233))
    y = 0
    for i in ims: out.paste(i, (0, y)); y += i.height + 16
    p = f"/tmp/{name}.png"; out.save(p); return p
S = f"{A}/scroll"
compose("family-seats", [
    ("Member, join page (dark): top and end of page", stack("fs-join", [f"{S}/join-dark-00.png", f"{S}/join-dark-03.png"])),
    ("Backer before posting (light): top and end", stack("fs-before", [f"{S}/back-before-light-00.png", f"{S}/back-before-light-01.png"])),
    ("Backer after posting (dark): top and end", stack("fs-after", [f"{S}/back-after-dark-00.png", f"{S}/back-after-dark-01.png"])),
], 390)
compose("docs-features", [("Docs: Features, 1280", f"{A}/docs/features-1280-dark-view.png"), ("Docs: Features, 390", f"{A}/docs/features-390-dark.png")], 760, 2400)
