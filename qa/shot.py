"""Screenshots of every Alajo route at 390 and 1280, OS dark and light. Usage: python3 qa/shot.py BASE [routes]"""
import sys, asyncio
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3490"
ROUTES = sys.argv[2].split(",") if len(sys.argv) > 2 and sys.argv[2] else ["/", "/onboarding", "/app", "/circles", "/circle/1", "/circle/1/contribute", "/circle/1/order", "/circle/1/payout", "/circle/3/penalty", "/circle/2/join", "/chip", "/nope"]
VIEWS = [("390", 390, 844), ("1280", 1280, 800)]
SCHEMES = sys.argv[3].split(",") if len(sys.argv) > 3 else ["dark", "light"]
OUT = "/workspace/alajo-chip/qa/shots"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for vn, w, h in VIEWS:
            for sc in SCHEMES:
                ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 500 else 1, color_scheme=sc)
                await ctx.add_init_script("try{localStorage.setItem('alajo.wallet','local');localStorage.setItem('alajo.onboarded','1')}catch(e){}")
                for r in ROUTES:
                    pg = await ctx.new_page()
                    errs = []
                    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                    try:
                        await pg.goto(BASE + r, wait_until="networkidle", timeout=90000)
                    except Exception as e:
                        print("warn", r, e)
                    await pg.wait_for_timeout(3500)
                    name = r.strip("/").replace("/", "_") or "landing"
                    await pg.screenshot(path=f"{OUT}/{name}-{vn}-{sc}-view.png", full_page=False)
                    if w < 500: await pg.add_style_tag(content='nav[aria-label="Main"]{display:none!important}')
                    await pg.screenshot(path=f"{OUT}/{name}-{vn}-{sc}.png", full_page=True)
                    if errs: print("console", vn, sc, r, errs[:3])
                    await pg.close()
                await ctx.close()
        await b.close()
asyncio.run(main())
