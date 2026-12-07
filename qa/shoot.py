"""Screenshots for before/after review. Usage: python3 qa/shoot.py BASE OUTDIR [routes] [views]
views: comma list of WxH (default 390x844,1280x800,360x640). Schemes: dark and light (OS preference)."""
import sys, asyncio, os
from playwright.async_api import async_playwright
BASE = sys.argv[1]
OUT = sys.argv[2]
ROUTES = sys.argv[3].split(",") if len(sys.argv) > 3 and sys.argv[3] else ["/", "/onboarding", "/app", "/circles", "/circle/1", "/circle/1/contribute", "/circle/1/order", "/circle/1/payout", "/circle/3/penalty", "/circle/2/join", "/chip", "/team", "/more"]
VIEWS = [tuple(int(x) for x in v.split("x")) for v in (sys.argv[4] if len(sys.argv) > 4 else "390x844,1280x800,360x640").split(",")]
os.makedirs(OUT, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for w, h in VIEWS:
            for sc in ["dark", "light"]:
                ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 500 else 1, color_scheme=sc)
                await ctx.add_init_script("try{localStorage.setItem('alajo.wallet','local');localStorage.setItem('alajo.onboarded','1')}catch(e){}")
                for r in ROUTES:
                    pg = await ctx.new_page()
                    try:
                        await pg.goto(BASE + r, wait_until="load", timeout=60000)
                    except Exception as e:
                        print("warn", r, str(e)[:80])
                    await pg.wait_for_timeout(3000)
                    # scroll through once so scroll-revealed sections play, as they do for a reader
                    hgt = await pg.evaluate("document.documentElement.scrollHeight")
                    y = 0
                    while y < hgt:
                        y += 500
                        await pg.evaluate(f"window.scrollTo(0, {y})")
                        await pg.wait_for_timeout(110)
                    await pg.evaluate("window.scrollTo(0, 0)")
                    await pg.wait_for_timeout(900)
                    name = r.strip("/").replace("/", "_") or "landing"
                    await pg.screenshot(path=f"{OUT}/{name}-{w}-{sc}-view.png", full_page=False)
                    if r == "/onboarding":
                        for s in range(1, 4):
                            btn = pg.get_by_role("button", name="Continue")
                            if await btn.count():
                                try:
                                    await btn.first.click(timeout=3000)
                                except Exception:
                                    await btn.first.click(force=True, timeout=3000)
                                await pg.wait_for_timeout(1200)
                                await pg.screenshot(path=f"{OUT}/{name}-step{s+1}-{w}-{sc}-view.png", full_page=False)
                    else:
                        await pg.screenshot(path=f"{OUT}/{name}-{w}-{sc}.png", full_page=True)
                    await pg.close()
                await ctx.close()
        await b.close()
asyncio.run(main())
