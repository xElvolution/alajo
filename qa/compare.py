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

def compose(name, panels, w=600, max_h=None):
    ims = [(label, load(p, w, max_h)) for label, p in panels]
    h = max(i.height for _, i in ims) + 70
    canvas = Image.new("RGB", (len(ims) * (w + 30) + 30, h + 30), (245, 240, 233))
    d = ImageDraw.Draw(canvas)
    x = 30
    for label, im in ims:
        d.text((x, 20), label, fill=(30, 23, 18), font=FONT)
        canvas.paste(im, (x, 70)); x += w + 30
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
compose("family-seats", [("Join: or have someone back you", f"{A}/web/circle_2_join-390-dark.png"), ("Backer: post the bond", f"{A}/web/circle_2_back?member={M}-390-light.png"), ("Backer: following the seat", f"{Q}/shots/e2e-backed-390.png")], 420, 2400)
compose("docs-features", [("Docs: Features, 1280", f"{A}/docs/features-1280-dark-view.png"), ("Docs: Features, 390", f"{A}/docs/features-390-dark.png")], 760, 2400)
