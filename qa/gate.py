"""Alajo UI QA gate: every route at 390 and 1280, OS dark and light: contrast, invisible text, text under the nav,
overlaps, card voids, overflow, uppercase labels and banned copy."""
import sys, json, asyncio, re
from playwright.async_api import async_playwright

BASE = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else "/workspace/alajo-chip/qa/gate.json"
ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 and sys.argv[3] else None
ROUTES = ["/", "/onboarding", "/app", "/circles", "/circle/1", "/circle/1/contribute", "/circle/1/order", "/circle/1/payout", "/circle/3/penalty", "/circle/3", "/circle/2", "/circle/2/join", "/chip", "/nope-404"]
if ONLY: ROUTES = ONLY  # any app: pass its routes explicitly
VIEWS = [("390", 390, 844), ("1280", 1280, 800)]
SCHEMES = ["dark", "light"]

JS = r"""
() => {
  const out = {overflow:null, contrast:[], invisible:[], undernav:[], overlap:[], voids:[], copy:[], brand:[]};
  const W = innerWidth;
  const sw = document.documentElement.scrollWidth;
  if (sw > W + 1) {
    const wide = [];
    document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 1) { const cs = getComputedStyle(e); if (cs.visibility !== 'hidden' && !e.closest('[class*="overflow-x-auto"],[class*="no-scrollbar"],.overflow-hidden,[style*="overflow"]')) wide.push((e.className && e.className.toString().slice(0,60)) || e.tagName); } });
    out.overflow = {sw, W, els: wide.slice(0,6)};
  }
  const CV = document.createElement('canvas'); CV.width = CV.height = 1; const CX = CV.getContext('2d', {willReadFrequently: true});
  const viaCanvas = c => { try { CX.clearRect(0,0,1,1); CX.fillStyle = '#000'; CX.fillStyle = c; CX.fillRect(0,0,1,1); const d = CX.getImageData(0,0,1,1).data; return [d[0],d[1],d[2],d[3]/255]; } catch (e) { return null; } };
  const parse = c => { if (!c || c === 'transparent') return null; const m = c.match(/^rgba?\(([^)]+)\)$/); if (!m) { return /oklch|oklab|color\(|lab\(|lch\(/.test(c) ? viaCanvas(c) : null; } const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0],p[1],p[2],p.length>3?p[3]:1]; };
  const lum = ([r,g,b]) => { const f = v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); };
  const blend = (top, bot) => { const a = top[3]; return [top[0]*a+bot[0]*(1-a), top[1]*a+bot[1]*(1-a), top[2]*a+bot[2]*(1-a), 1]; };
  const PAGE = (() => { for (const el of [document.body, document.documentElement]) { const c = parse(getComputedStyle(el).backgroundColor); if (c && c[3] > 0.5) return [c[0],c[1],c[2],1]; } return matchMedia('(prefers-color-scheme: dark)').matches ? [18,14,11,1] : [250,246,240,1]; })();
  const visible = e => { if (e.checkVisibility && !e.checkVisibility()) return false; const dc = e.closest('details:not([open])'); if (dc && !e.closest('summary')) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; let n = e, op = 1; while (n && n.nodeType === 1) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return false; op *= parseFloat(cs.opacity); n = n.parentElement; } return op > 0.15; };
  const bgOf = e => { const layers = []; let n = e; let image = false; while (n && n.nodeType === 1) { const cs = getComputedStyle(n); if (cs.backgroundImage && cs.backgroundImage !== 'none' && !/gradient\(.*transparent/.test('') ) { if (/url\(/.test(cs.backgroundImage)) image = true; if (/gradient/.test(cs.backgroundImage)) { const cols = cs.backgroundImage.match(/rgba?\([^)]+\)/g); if (cols && cols.length) { const c = parse(cols[Math.floor(cols.length/2)]); if (c && c[3] > 0.5) { layers.push(c); if (c[3] >= 0.98) break; } } } } const c = parse(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.98) break; } if (n.tagName === 'IMG' || n.tagName === 'PICTURE' || n.tagName === 'VIDEO') image = true; n = n.parentElement; }
    let base = PAGE.slice(); for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base); return {bg: base, image}; };
  const bgAt = e => { const r = e.getBoundingClientRect(); const x = r.left + Math.min(r.width/2, 12), y = r.top + r.height/2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return null; const st = document.elementsFromPoint(x, y); if (!st.length) return null; for (const s of st) { if (s === e || e.contains(s) || s.contains(e)) break; const p = getComputedStyle(s).position; if (p === 'fixed' || p === 'sticky') return null; let a = s.parentElement, cov = false; while (a) { const pa = getComputedStyle(a).position; if ((pa === 'fixed' || pa === 'sticky') && !a.contains(e)) { cov = true; break; } a = a.parentElement; } if (cov) return null; } const layers = []; let image = false; for (const s of st) { if (s !== e && e.contains(s)) continue; const cs = getComputedStyle(s); if (s.tagName === 'IMG' || s.tagName === 'VIDEO' || s.tagName === 'CANVAS' || /url\(/.test(cs.backgroundImage)) { image = true; break; } let op = parseFloat(cs.opacity); if (/gradient/.test(cs.backgroundImage)) { const cols = cs.backgroundImage.match(/rgba?\([^)]+\)/g); if (cols) { const c = parse(cols[Math.floor(cols.length/2)]); if (c && c[3]*op > 0.4) { layers.push([c[0],c[1],c[2],c[3]*op]); if (c[3]*op >= 0.98) break; } } } const c = parse(cs.backgroundColor); if (c && c[3] > 0) { layers.push([c[0],c[1],c[2],c[3]*op]); if (c[3]*op >= 0.98) break; } } let base = PAGE.slice(); for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base); return {bg: base, image}; };
  const clipped = e => { const r = e.getBoundingClientRect(); let n = e.parentElement; while (n && n.nodeType === 1) { const cs = getComputedStyle(n); if (/(hidden|clip|auto|scroll)/.test(cs.overflow + cs.overflowX + cs.overflowY)) { const pr = n.getBoundingClientRect(); const ix = Math.min(r.right, pr.right) - Math.max(r.left, pr.left); const iy = Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top); if (ix < 2 || iy < r.height * 0.5) return true; } n = n.parentElement; } return false; };
  const hasImgBehind = e => { const r = e.getBoundingClientRect(); const x = r.left + r.width/2, y = r.top + r.height/2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const st = document.elementsFromPoint(x, y); return st.some(s => s.tagName === 'IMG' || s.tagName === 'PICTURE' || s.tagName === 'CANVAS' || s.tagName === 'VIDEO' || (s.tagName === 'svg' && s.getBoundingClientRect().width > 120)); };
  const label = e => { const t = (e.innerText || e.textContent || '').trim().replace(/\s+/g,' ').slice(0,50); return t; };
  const textEls = [];
  document.querySelectorAll('body *').forEach(e => { if (['SCRIPT','STYLE','NOSCRIPT','svg','path'].includes(e.tagName)) return; const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 0); if (own && visible(e) && !clipped(e)) textEls.push(e); });
  for (const e of textEls) {
    const cs = getComputedStyle(e); const fg = parse(e instanceof SVGElement ? cs.fill : cs.color); if (!fg) continue;
    const dbg = e.closest && e.closest('[data-bg]'); const {bg, image} = dbg ? {bg: viaCanvas(dbg.getAttribute('data-bg')).map((v,i)=> i===3 ? 1 : v), image: false} : (bgAt(e) || bgOf(e));
    if (e.closest('[aria-hidden="true"]') && !e.closest('button,a')) continue;
    let op = 1; let n = e; while (n && n.nodeType === 1) { op *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; }
    const fgc = blend([fg[0],fg[1],fg[2],fg[3]*op], bg);
    const L1 = lum(fgc), L2 = lum(bg); const ratio = (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700; const large = size >= 24 || (size >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    const disabled = e.closest('button:disabled,[aria-disabled="true"]');
    const behind = image || hasImgBehind(e);
    if (ratio < 1.6 && !behind) out.invisible.push({t: label(e), ratio: +ratio.toFixed(2)});
    else if (ratio < need && !behind && !disabled) out.contrast.push({t: label(e), ratio: +ratio.toFixed(2), need, fg: cs.color, size});
  }
  // bottom nav: fixed, at the bottom, wide
  let nav = null; document.querySelectorAll('nav, [class*="fixed"]').forEach(e => { const cs = getComputedStyle(e); if (cs.position !== 'fixed') return; const r = e.getBoundingClientRect(); if (r.bottom >= innerHeight - 40 && r.height < 160 && r.height > 30 && r.width > 280 && visible(e)) nav = e; });
  if (nav) { const nr = nav.getBoundingClientRect();
    for (const e of textEls) { if (nav.contains(e)) continue; let fixed = false; let n = e; while (n && n.nodeType === 1) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') { fixed = true; break; } n = n.parentElement; } if (fixed) continue; const r = e.getBoundingClientRect(); if (r.bottom > nr.top + 2 && r.top < nr.bottom && r.right > nr.left && r.left < nr.right) out.undernav.push(label(e)); } }
  // overlap between unrelated text boxes
  const boxes = textEls.map(e => ({e, r: e.getBoundingClientRect()})).filter(b => b.r.top < innerHeight*3);
  for (let i = 0; i < boxes.length; i++) for (let j = i+1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue; const x = Math.max(0, Math.min(a.r.right,b.r.right) - Math.max(a.r.left,b.r.left)); const y = Math.max(0, Math.min(a.r.bottom,b.r.bottom) - Math.max(a.r.top,b.r.top)); const area = x*y; const small = Math.min(a.r.width*a.r.height, b.r.width*b.r.height); if (small > 20 && area / small > 0.35 && (() => { const ra = [...a.e.getClientRects()], rb = [...b.e.getClientRects()]; return ra.some(p => rb.some(q => { const ox = Math.min(p.right,q.right) - Math.max(p.left,q.left), oy = Math.min(p.bottom,q.bottom) - Math.max(p.top,q.top); return ox > 2 && oy > 2; })); })()) { const fa = [a.e,b.e].some(z => { let n=z; while(n&&n.nodeType===1){ const p=getComputedStyle(n).position; if(p==='fixed'||p==='sticky') return true; n=n.parentElement;} return false; }); if (!fa && label(a.e) !== label(b.e)) out.overlap.push([label(a.e), label(b.e)]); } }
  out.overlap = out.overlap.slice(0, 12);
  // card voids
  document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); if (r.height < 140 || r.width < 120 || !visible(e)) return; const rad = parseFloat(cs.borderTopLeftRadius); const bgc = parse(cs.backgroundColor); const card = rad >= 12 && ((bgc && bgc[3] > 0.02) || cs.borderTopWidth !== '0px' || /gradient/.test(cs.backgroundImage)); if (!card) return; if (e.querySelector('img,picture,canvas,video') || /url\(/.test(cs.backgroundImage)) return; let maxB = r.top, minT = r.bottom; e.querySelectorAll('*').forEach(c => { if (!c.childElementCount && visible(c)) { const cr = c.getBoundingClientRect(); const ccs = getComputedStyle(c); if (ccs.position === 'absolute' && (c.closest('[aria-hidden="true"]') || c.tagName==='svg')) return; if (cr.height > 0 && cr.width > 0) { maxB = Math.max(maxB, cr.bottom); minT = Math.min(minT, cr.top); } } }); const gap = r.bottom - maxB; const pb = parseFloat(cs.paddingBottom) || 0; if (gap - pb > 72 && (gap - pb) / r.height > 0.3) out.voids.push({cls: (e.className||'').toString().slice(0,60), h: Math.round(r.height), gap: Math.round(gap - pb), t: label(e).slice(0,30)}); });
  out.voids = out.voids.slice(0, 10);
  // copy rules: uppercase labels, banned words, em dashes, old brands
  document.querySelectorAll('body *').forEach(e => { if (!visible(e)) return; const cs = getComputedStyle(e); const own = [...e.childNodes].some(n => n.nodeType === 3 && /[a-z]{2}/i.test(n.textContent)); if (own && cs.textTransform === 'uppercase') out.copy.push('uppercase: ' + label(e)); });
  const txt = document.body.innerText;
  for (const w of txt.split(/\s+/)) { if (/^[A-Z]{4,}$/.test(w) && !/^(USDT0|NAND|LATCH|OKB|TAPEOUT|SHA)$/.test(w)) out.copy.push('caps: ' + w); }
  const bad = txt.match(/.{0,25}(\bdemo\b|\bclone\b|inspired by|\u2014).{0,25}/gi); if (bad) out.brand.push(...bad.slice(0,5));
  if (/demo|clone|\u2014/i.test(document.title)) out.brand.push('title: ' + document.title);
  return out;
}
"""

async def resolve(ctx, r):
    if r == "COPY_ID":
        pg = await ctx.new_page(); await pg.goto(BASE + "/app/copy", wait_until="load", timeout=90000); await pg.wait_for_timeout(6000)
        h = await pg.evaluate("() => { const a = [...document.querySelectorAll('a[href^=\"/app/copy/\"]')][0]; return a ? a.getAttribute('href') : null; }"); await pg.close(); return h
    if r == "PRED_ID":
        pg = await ctx.new_page(); await pg.goto(BASE + "/app/predictions", wait_until="load", timeout=90000); await pg.wait_for_timeout(6000)
        h = await pg.evaluate("() => { const a = [...document.querySelectorAll('a[href^=\"/app/predictions/\"]')][0]; return a ? a.getAttribute('href') : null; }"); await pg.close(); return h
    return r

async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for scheme in SCHEMES:
            for vk, w, h in VIEWS:
                ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, color_scheme=scheme)
                await ctx.add_init_script("try{ if(!location.search.includes('onboarding=1')) localStorage.setItem('alajo.onboarded','1'); localStorage.setItem('alajo.wallet','local'); }catch(e){}")
                for r0 in ROUTES:
                    if ONLY and r0 not in ONLY: continue
                    r = "/app?onboarding=1" if r0 == "ONBOARD" else await resolve(ctx, r0)
                    if not r: res[f"{r0}|{vk}|{scheme}"] = {"error": "no link found"}; continue
                    pg = await ctx.new_page()
                    errs = []
                    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
                    try:
                        await pg.goto(BASE + r, wait_until="load", timeout=90000)
                        await pg.wait_for_timeout(4500)
                        top = await pg.evaluate(JS)
                        hgt = await pg.evaluate("document.documentElement.scrollHeight"); y = 0
                        while y < hgt:
                            y += 500; await pg.evaluate(f"window.scrollTo(0, {y})"); await pg.wait_for_timeout(110)
                        await pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); await pg.wait_for_timeout(1500)
                        bot = await pg.evaluate(JS)
                        for k in ["contrast","invisible","overlap","voids","copy","brand"]:
                            seen = {json.dumps(x, sort_keys=True) for x in top[k]}
                            top[k] += [x for x in bot[k] if json.dumps(x, sort_keys=True) not in seen]
                        top["undernav"] = bot["undernav"]
                        top["errors"] = errs
                        res[f"{r0 if r0 != 'COPY_ID' and r0 != 'PRED_ID' else r}|{vk}|{scheme}"] = top
                    except Exception as e:
                        res[f"{r}|{vk}|{scheme}"] = {"error": str(e)[:200]}
                    await pg.close()
                await ctx.close()
        await b.close()
    json.dump(res, open(OUT, "w"), indent=1)
    keys = ["overflow","contrast","invisible","undernav","overlap","voids","copy","brand","errors","error"]
    tot = {k: 0 for k in keys}
    for k, v in res.items():
        flags = {kk: (len(v[kk]) if isinstance(v.get(kk), list) else (1 if v.get(kk) else 0)) for kk in keys}
        for kk in keys: tot[kk] += flags[kk]
        bad = {kk: n for kk, n in flags.items() if n}
        print(("FAIL " if bad else "pass ") + k, bad if bad else "")
    print("TOTAL", tot)
asyncio.run(main())
