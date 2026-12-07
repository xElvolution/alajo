import asyncio, json
from playwright.async_api import async_playwright
SITES = {"mercury": "https://mercury.com", "monzo": "https://monzo.com", "linear": "https://linear.app", "wise": "https://wise.com/gb/"}
JS = r"""() => {
 const pick = (sel) => { const e = document.querySelector(sel); if (!e) return null; const c = getComputedStyle(e); return {sel, text:(e.innerText||'').slice(0,60), font:c.fontFamily.slice(0,80), size:c.fontSize, weight:c.fontWeight, lh:c.lineHeight, ls:c.letterSpacing, color:c.color, bg:c.backgroundColor, radius:c.borderRadius, pad:c.padding, border:c.border}; };
 const body = getComputedStyle(document.body);
 const btns = [...document.querySelectorAll('a,button')].filter(e=>{const c=getComputedStyle(e);return c.backgroundColor!=='rgba(0, 0, 0, 0)'&&e.offsetHeight>28&&e.offsetHeight<70}).slice(0,4).map(e=>{const c=getComputedStyle(e);return {text:e.innerText.slice(0,30),bg:c.backgroundColor,color:c.color,radius:c.borderRadius,pad:c.padding,h:e.offsetHeight,font:c.fontFamily.slice(0,40),size:c.fontSize,weight:c.fontWeight}});
 const cards = [...document.querySelectorAll('div,section,article')].filter(e=>{const c=getComputedStyle(e);return parseFloat(c.borderRadius)>=8 && e.offsetWidth>200 && e.offsetHeight>120 && (c.backgroundColor!=='rgba(0, 0, 0, 0)'||c.borderStyle!=='none')}).slice(0,4).map(e=>{const c=getComputedStyle(e);return {radius:c.borderRadius,bg:c.backgroundColor,border:c.border,shadow:c.boxShadow.slice(0,90)}});
 return {bodyFont: body.fontFamily, bodyBg: body.backgroundColor, bodyColor: body.color, bodySize: body.fontSize, h1: pick('h1'), h2: pick('h2'), p: pick('p'), btns, cards};
}"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
    out = {}
    for name, url in SITES.items():
      for w,h in ((1280,800),(390,844)):
        pg = await b.new_page(viewport={"width":w,"height":h})
        try:
          await pg.goto(url, wait_until="domcontentloaded", timeout=45000); await pg.wait_for_timeout(5000)
          await pg.screenshot(path=f"{name}-{w}.png")
          if w==1280: out[name] = await pg.evaluate(JS)
        except Exception as e: print(name, w, e)
        await pg.close()
    json.dump(out, open("values.json","w"), indent=1)
    await b.close()
asyncio.run(main())
