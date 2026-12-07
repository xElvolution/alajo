import asyncio
from playwright.async_api import async_playwright
SITES = {"voxro":"https://voxro.shieldsuite.xyz","latch":"https://okblatch.xyz","onile":"https://onile-one.vercel.app/","kickoff":"https://www.kick0ff.com/","chipshop":"https://chipshop-alpha.vercel.app","fishwire":"https://fishwire.pages.dev","khasi":"https://khasi.hoymick240.workers.dev","tapefly":"https://tapefly.xyz","tapelock-milestone":"https://tapelock.vercel.app","fairgrid":"https://fairgrid-xlayer.vercel.app","sotechy":"https://sotechy.shop/","proofdrop":"https://proofdrop.uconfidant.tech/"}
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for name, url in SITES.items():
      pg = await b.new_page(viewport={"width":1280,"height":800})
      try:
        await pg.goto(url, wait_until="domcontentloaded", timeout=30000); await pg.wait_for_timeout(4500)
        await pg.screenshot(path=f"rivals/{name}.png")
        print("ok", name)
      except Exception as e: print("fail", name, str(e)[:100])
      await pg.close()
    await b.close()
asyncio.run(main())
