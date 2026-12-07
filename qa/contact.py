"""Contact sheets from qa/shots: one per width and scheme, full page shots side by side, labelled by route."""
from PIL import Image, ImageDraw, ImageFont
import os
D = os.path.dirname(os.path.abspath(__file__)); S = f"{D}/shots"
ROUTES = ["landing", "onboarding", "app", "circles", "circle_1", "circle_1_contribute", "circle_1_order", "circle_1_payout", "circle_3_penalty", "circle_2_join", "chip", "nope"]
try: F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
except Exception: F = ImageFont.load_default()
for w, cols, tw in (("390", 6, 320), ("1280", 4, 560)):
    for sc in ("dark", "light"):
        tiles = []
        for r in ROUTES:
            p = f"{S}/{r}-{w}-{sc}.png"
            if not os.path.exists(p): continue
            im = Image.open(p).convert("RGB"); im = im.resize((tw, int(im.height * tw / im.width)), Image.LANCZOS)
            tiles.append(("/" if r == "landing" else "/" + r.replace("_", "/"), im))
        pad, lab = 28, 40
        rows = (len(tiles) + cols - 1) // cols
        rh = [max(t[1].height for t in tiles[i * cols:(i + 1) * cols]) for i in range(rows)]
        bg = (36, 30, 26) if sc == "light" else (214, 204, 192)
        fg = (250, 243, 234) if sc == "light" else (30, 23, 18)
        sheet = Image.new("RGB", (cols * (tw + pad) + pad, sum(h + lab + pad for h in rh) + pad + 56), bg)
        d = ImageDraw.Draw(sheet); d.text((pad, 18), f"Alajo  ·  {w}px  ·  OS {sc} mode  ·  full pages", fill=fg, font=F)
        y = 56 + pad
        for ri in range(rows):
            for ci, (name, im) in enumerate(tiles[ri * cols:(ri + 1) * cols]):
                x = pad + ci * (tw + pad)
                d.text((x, y), name, fill=fg, font=F); sheet.paste(im, (x, y + lab))
            y += rh[ri] + lab + pad
        out = f"{D}/contact-sheet-{w}-{sc}.png"; sheet.save(out, optimize=True); print(out, sheet.size)
