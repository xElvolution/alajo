"""Theme persistence and first paint: the saved choice must be on <html> before the app hydrates.
Usage: python3 qa/theme_check.py http://localhost:3490/app http://localhost:3491/"""
import sys, json
from playwright.sync_api import sync_playwright
CASES = [("dark", "light", "dark"), ("light", "dark", "light"), ("system", "dark", "dark"), ("system", "light", "light"), (None, "dark", "dark")]
out, ok = [], True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for url in sys.argv[1:]:
        for pref, os_scheme, want in CASES:
            ctx = b.new_context(color_scheme=os_scheme, viewport={"width": 390, "height": 844})
            init = "document.addEventListener('DOMContentLoaded', () => { window.__first = document.documentElement.getAttribute('data-theme'); }, {once: true});"
            if pref: init = f"localStorage.setItem('alajo.theme', '{pref}');" + init
            ctx.add_init_script(init)
            pg = ctx.new_page(); pg.goto(url, wait_until="load"); pg.wait_for_timeout(800)
            first = pg.evaluate("window.__first"); after = pg.evaluate("document.documentElement.getAttribute('data-theme')")
            good = first == want and after == want
            ok &= good
            out.append({"url": url, "saved": pref, "os": os_scheme, "first_paint": first, "after_hydration": after, "pass": good})
            print("pass" if good else "FAIL", url, "saved", pref, "os", os_scheme, "->", first, after)
            ctx.close()
    b.close()
json.dump(out, open("/workspace/alajo-chip/qa/after/theme-check.json", "w"), indent=1)
print("ALL PASS" if ok else "FAILURES")
