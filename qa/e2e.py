"""End to end on the local X Layer fork, through the real UI. Takes an anvil snapshot first and reverts after,
so the seeded circles stay as they were. Usage: python3 qa/e2e.py [BASE]"""
import sys, json, asyncio, urllib.request
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3490"
RPC = "http://127.0.0.1:8546"
OUT = "/workspace/alajo-chip/qa/shots"
def rpc(m, p=[]):
    r = urllib.request.urlopen(urllib.request.Request(RPC, json.dumps({"jsonrpc": "2.0", "id": 1, "method": m, "params": p}).encode(), {"content-type": "application/json"}))
    return json.loads(r.read())["result"]
results = []
def check(name, ok):
    results.append((name, ok)); print(("PASS " if ok else "FAIL ") + name)

async def main():
    snap = rpc("evm_snapshot")
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
            for vn, w, h in [("390", 390, 844), ("1280", 1280, 800)]:
                ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 500 else 1)
                await ctx.add_init_script("try{localStorage.setItem('alajo.wallet','local');localStorage.setItem('alajo.onboarded','1')}catch(e){}")
                pg = await ctx.new_page()
                # 1. contribute: the user's payment is the last one, so it closes round 3 and pays the user
                await pg.goto(BASE + "/circle/1/contribute", wait_until="networkidle")
                await pg.get_by_role("button", name="Pay 10 USDT0").click()
                await pg.get_by_text("Paid, and the pot is yours").wait_for(timeout=60000)
                check(f"{vn} pay closes the round and pays the user", True)
                await pg.screenshot(path=f"{OUT}/e2e-paid-{vn}.png", full_page=True)
                await pg.get_by_role("link", name="See your payout").click()
                await pg.get_by_text("You received").first.wait_for(timeout=30000)
                txt = await pg.content()
                check(f"{vn} payout receipt shows 49.75", "49.75" in txt)
                await pg.wait_for_timeout(1500)
                await pg.screenshot(path=f"{OUT}/e2e-payout-{vn}.png", full_page=True)
                # 2. join the open circle
                await pg.goto(BASE + "/circle/2/join", wait_until="networkidle")
                await pg.get_by_role("checkbox").check()
                await pg.get_by_role("button", name="Lock 25 USDT0 and take seat 4").click()
                await pg.get_by_text("You hold seat 4").first.wait_for(timeout=60000)
                check(f"{vn} join takes seat 4", True)
                await pg.screenshot(path=f"{OUT}/e2e-joined-{vn}.png", full_page=True)
                # 3. the chip answers a live step call
                await pg.goto(BASE + "/chip", wait_until="networkidle")
                await pg.get_by_role("button", name="Run one beat on the chip").click()
                await pg.get_by_text("The chip answers").wait_for(timeout=30000)
                check(f"{vn} chip step answers", True)
                await pg.screenshot(path=f"{OUT}/e2e-chip-{vn}.png", full_page=True)
                await ctx.close()
                rpc("evm_revert", [snap]); snap = rpc("evm_snapshot")
            # 4. create a circle (desktop)
            ctx = await b.new_context(viewport={"width": 1280, "height": 800})
            await ctx.add_init_script("try{localStorage.setItem('alajo.wallet','local');localStorage.setItem('alajo.onboarded','1')}catch(e){}")
            pg = await ctx.new_page()
            await pg.goto(BASE + "/circles", wait_until="networkidle")
            await pg.get_by_role("button", name="Start a circle").first.click()
            await pg.get_by_placeholder("Friday circle").fill("Sunday savers")
            await pg.screenshot(path=f"{OUT}/e2e-create-sheet-1280.png")
            await pg.get_by_role("button", name="Create and take seat 1").click()
            await pg.get_by_role("heading", name="Sunday savers").wait_for(timeout=60000)
            check("1280 create circle opens the new circle", True)
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f"{OUT}/e2e-created-1280.png", full_page=True)
            await ctx.close()
            await b.close()
    finally:
        rpc("evm_revert", [snap])
    bad = [n for n, ok in results if not ok]
    print(f"{len(results) - len(bad)}/{len(results)} passed")
    sys.exit(1 if bad else 0)
asyncio.run(main())
