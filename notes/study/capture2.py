import asyncio
from playwright.async_api import async_playwright
SITES = {"monzo-savings": "https://monzo.com/current-account/savings", "mercury-personal": "https://mercury.com/personal-banking", "piggyvest": "https://www.piggyvest.com", "ramp": "https://ramp.com", "cashapp": "https://cash.app", "revolut": "https://www.revolut.com"}
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for name, url in SITES.items():
      for w,h in ((1280,800),(390,844)):
        pg = await b.new_page(viewport={"width":w,"height":h})
        try:
          await pg.goto(url, wait_until="domcontentloaded", timeout=45000); await pg.wait_for_timeout(5000)
          for sel in ["text=Accept all", "text=Reject all", "text=Accept"]:
            try: await pg.click(sel, timeout=1200); break
            except Exception: pass
          for y in range(0, 6000, 800):
            await pg.evaluate(f"window.scrollTo(0,{y})"); await pg.wait_for_timeout(250)
          await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(800)
          await pg.screenshot(path=f"{name}-{w}-full.png", full_page=True, timeout=60000)
        except Exception as e: print(name, w, str(e)[:120])
        await pg.close()
    await b.close()
asyncio.run(main())
