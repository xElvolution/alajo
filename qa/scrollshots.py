"""Real viewport frames, scrolled through a page, plus a check that nothing at the end of the page is hidden under the
bottom nav and that no sticky bar sits over content at rest. Usage: python3 qa/scrollshots.py BASE OUTDIR"""
import sys, json, asyncio, urllib.request, os
from playwright.async_api import async_playwright
BASE, OUT = sys.argv[1], sys.argv[2]
RPC = "http://127.0.0.1:8546"
os.makedirs(OUT, exist_ok=True)
B05 = "0xa1a1000000000000000000000000000000000b05"
def rpc(m, p=[]):
    r = urllib.request.urlopen(urllib.request.Request(RPC, json.dumps({"jsonrpc": "2.0", "id": 1, "method": m, "params": p}).encode(), {"content-type": "application/json"}))
    return json.loads(r.read())["result"]

CHECK = """() => {
  const H = innerHeight;
  const fixed = [...document.querySelectorAll('body *')].filter(e => { const p = getComputedStyle(e).position; return (p === 'fixed' || p === 'sticky') && e.getBoundingClientRect().height > 20 && e.getBoundingClientRect().width > 200; });
  const nav = fixed.find(e => { const r = e.getBoundingClientRect(); return r.bottom >= H - 2 && r.top > H / 2; });
  const head = fixed.find(e => { const r = e.getBoundingClientRect(); return r.top <= 1 && r.bottom < H / 3; });
  const navTop = nav ? nav.getBoundingClientRect().top : H;
  const headBottom = head ? head.getBoundingClientRect().bottom : 0;
  // leaf text and controls that are visible on screen
  const els = [...document.querySelectorAll('main *, [role=main] *, body *')].filter(e => {
    if (fixed.some(f => f.contains(e))) return false;
    if (e.closest('details:not([open])') && !e.closest('summary')) return false;
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || ['BUTTON','INPUT','A'].includes(e.tagName);
    if (!own) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none';
  });
  const docEnd = document.scrollingElement.scrollTop + H >= document.scrollingElement.scrollHeight - 2;
  // at the very end of the page, no content may sit under the bottom nav
  const underNav = docEnd ? els.filter(e => { const r = e.getBoundingClientRect(); return r.bottom > navTop + 1 && r.top < H; }).map(e => (e.innerText || e.value || e.tagName).trim().slice(0, 50)) : [];
  // at the very top, nothing under the header
  const atTop = document.scrollingElement.scrollTop < 2;
  const underHead = atTop ? els.filter(e => { const r = e.getBoundingClientRect(); return r.top < headBottom - 1 && r.bottom > 0; }).map(e => (e.innerText || '').trim().slice(0, 50)) : [];
  return { navTop, headBottom, docEnd, atTop, underNav: [...new Set(underNav)].slice(0, 8), underHead: [...new Set(underHead)].slice(0, 8), height: document.scrollingElement.scrollHeight };
}"""

async def frames(ctx, url, tag, results, prep=None):
    pg = await ctx.new_page()
    await pg.goto(BASE + url, wait_until="load"); await pg.wait_for_timeout(2500)
    if prep: await prep(pg)
    H = 844; i = 0; y = 0
    top = await pg.evaluate(CHECK)
    while True:
        await pg.evaluate(f"window.scrollTo(0, {y})"); await pg.wait_for_timeout(450)
        await pg.screenshot(path=f"{OUT}/{tag}-{i:02d}.png")
        h = await pg.evaluate("document.scrollingElement.scrollHeight")
        if y + H >= h: break
        y += H - 160; i += 1
    end = await pg.evaluate(CHECK)
    results[tag] = {"top": top, "end": end, "frames": i + 1}
    print(tag, "frames", i + 1, "underNav@end", end["underNav"], "underHeader@top", top["underHead"])
    await pg.close()

async def main():
    results = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for scheme in ["dark", "light"]:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, color_scheme=scheme)
            await ctx.add_init_script("try{localStorage.setItem('alajo.wallet','local');localStorage.setItem('alajo.onboarded','1')}catch(e){}")
            await frames(ctx, "/circle/2/join", f"join-{scheme}", results)
            await frames(ctx, "/circle/2/back?member=" + B05, f"back-before-{scheme}", results)
            snap = rpc("evm_snapshot")
            try:
                async def post(pg):
                    await pg.get_by_role("checkbox").check()
                    await pg.get_by_role("button", name="Post 125 USDT0 and back seat 4").click()
                    await pg.get_by_text("You back this seat").first.wait_for(timeout=60000)
                    await pg.wait_for_timeout(1500)
                await frames(ctx, "/circle/2/back?member=" + B05, f"back-after-{scheme}", results, post)
            finally:
                rpc("evm_revert", [snap])
            await ctx.close()
        await b.close()
    json.dump(results, open(f"{OUT}/scroll-check.json", "w"), indent=1)
    bad = {k: v for k, v in results.items() if v["end"]["underNav"] or v["top"]["underHead"]}
    print("ISSUES" if bad else "NO OVERLAP AT REST", list(bad))
asyncio.run(main())
