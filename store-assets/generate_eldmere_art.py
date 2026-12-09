#!/usr/bin/env python3
"""Eldmere: The Ninth Oath — original procedural store art (PIL only, no external assets).
Motif: Concord of Three Lanterns (Dawnlight gold / Wildheart teal / Duskfire ember)
inside a nine-diamond oath ring, black-glass crown of the Hollow King above.
Font: Noto Serif Display / Noto Sans (SIL OFL 1.1, system fonts).
Rendered at 4x supersample, downscaled with LANCZOS.
"""
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 4  # supersample
SERIF = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-ExtraBold.ttf"
SERIF_B = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Bold.ttf"
SANS_B = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"

def lerp(a, b, t): return tuple(int(a[i] + (b[i]-a[i])*t) for i in range(3))
def grad(w, h, stops):
    """vertical gradient; stops = [(pos0..1, rgb), ...]"""
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y/(h-1)
        for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
            if p0 <= t <= p1:
                d.line([(0, y), (w, y)], fill=lerp(c0, c1, (t-p0)/max(p1-p0, 1e-9)))
                break
    return img

def glow(base, cx, cy, r, color, alpha=110):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([cx-r, cy-r, cx+r, cy+r], fill=color+(alpha,))
    layer = layer.filter(ImageFilter.GaussianBlur(r*0.55))
    base.alpha_composite(layer)

def diamond(d, cx, cy, r, fill, outline=None, width=1):
    d.polygon([(cx, cy-r), (cx+r*0.62, cy), (cx, cy+r), (cx-r*0.62, cy)],
              fill=fill, outline=outline, width=width)

def crown(d, cx, cy, w, h, body=(14, 10, 24), facet=(38, 30, 64), rim=(212, 164, 74)):
    """Black-glass crown: jagged spikes, faceted, thin gold rim. cy = base centre."""
    x0, x1 = cx-w/2, cx+w/2
    spikes = [(-0.50, 0.55), (-0.34, 0.95), (-0.18, 0.45), (0.0, 1.0),
              (0.18, 0.45), (0.34, 0.95), (0.50, 0.55)]
    pts = [(cx+fx*w, cy-fy*h) for fx, fy in spikes] + [(x1, cy), (x0, cy)]
    d.polygon(pts, fill=body, outline=rim, width=max(2,int(w*0.008)))
    # glass facets: translucent violet shards from base to spike valleys
    for fx, fy in spikes[1:-1:2]:
        d.polygon([(cx+fx*w, cy-fy*h), (cx+(fx+0.10)*w, cy), (cx+(fx-0.10)*w, cy)], fill=facet)
    d.polygon([(cx, cy-h), (cx+0.07*w, cy), (cx-0.07*w, cy)], fill=(56, 42, 90))
    # spike tips
    for fx, fy in spikes:
        if fy > 0.8:
            diamond(d, cx+fx*w, cy-fy*h-0.03*h, 0.055*w, rim)
    # base band
    d.rectangle([x0, cy-0.18*h, x1, cy], fill=body, outline=rim, width=max(2, int(w*0.012)))
    for fx in (-0.32, 0.0, 0.32):
        diamond(d, cx+fx*w, cy-0.09*h, 0.045*w, (150, 60, 80) if fx else (120, 80, 190))

def lantern(base, cx, cy, w, h, flame, core, frame=(24, 18, 30), trim=(212, 164, 74)):
    """Arched medieval lantern centred at (cx,cy); w,h = glass body size."""
    d = ImageDraw.Draw(base, "RGBA")
    glow(base, cx, cy, w*1.55, flame, alpha=95)
    d = ImageDraw.Draw(base, "RGBA")
    x0, x1, y0, y1 = cx-w/2, cx+w/2, cy-h/2, cy+h/2
    lw = max(3, int(w*0.055))
    # hanging ring + cap
    d.ellipse([cx-w*0.13, y0-h*0.30, cx+w*0.13, y0-h*0.04], outline=trim, width=lw)
    d.polygon([(cx-w*0.62, y0+h*0.02), (cx+w*0.62, y0+h*0.02),
               (cx+w*0.30, y0-h*0.16), (cx-w*0.30, y0-h*0.16)], fill=frame, outline=trim, width=lw//2)
    # glass body: tapered arch
    body = [(x0+w*0.08, y0), (x1-w*0.08, y0), (x1, y1-h*0.10),
            (cx+w*0.30, y1), (cx-w*0.30, y1), (x0, y1-h*0.10)]
    d.polygon(body, fill=lerp(flame, (30, 16, 20), 0.45)+(235,))
    # inner glow of glass
    inner = Image.new("RGBA", base.size, (0, 0, 0, 0))
    di = ImageDraw.Draw(inner)
    di.ellipse([cx-w*0.42, cy-h*0.42, cx+w*0.42, cy+h*0.46], fill=flame+(150,))
    inner = inner.filter(ImageFilter.GaussianBlur(w*0.16))
    mask = Image.new("L", base.size, 0)
    ImageDraw.Draw(mask).polygon(body, fill=255)
    base.paste(Image.alpha_composite(base.convert("RGBA"), inner), (0, 0), mask)
    d = ImageDraw.Draw(base, "RGBA")
    # flame: layered teardrops
    for scale, col in [(1.0, flame), (0.62, lerp(flame, (255, 240, 200), 0.55)), (0.34, core)]:
        fw, fh = w*0.30*scale, h*0.52*scale
        fy = cy + h*0.20
        d.polygon([(cx, fy-fh), (cx+fw/2, fy-fh*0.25), (cx+fw*0.34, fy),
                   (cx-fw*0.34, fy), (cx-fw/2, fy-fh*0.25)], fill=col+(255,))
    d.ellipse([cx-w*0.05, cy+h*0.16, cx+w*0.05, cy+h*0.24], fill=(40, 24, 16, 255))
    # frame: outline, vertical bars, arch top bar, base
    d.polygon(body, outline=frame, width=lw*2)
    d.polygon(body, outline=trim, width=max(2, lw//2))
    for fx in (-0.25, 0.25):
        d.line([(cx+fx*w, y0+2), (cx+fx*w*1.12, y1-h*0.06)], fill=frame, width=lw)
    d.line([(x0+w*0.04, y0+h*0.16), (x1-w*0.04, y0+h*0.16)], fill=frame, width=lw)
    d.polygon([(cx-w*0.58, y1+h*0.10), (cx+w*0.58, y1+h*0.10),
               (cx+w*0.36, y1-h*0.02), (cx-w*0.36, y1-h*0.02)], fill=frame, outline=trim, width=lw//2)
    diamond(d, cx, y1+h*0.045, w*0.07, trim)

def pine(d, cx, base_y, h, color):
    w = h*0.42
    for i, (fy, fw) in enumerate([(0.0, 1.0), (0.34, 0.74), (0.62, 0.46)]):
        yb = base_y - h*fy
        d.polygon([(cx-w*fw/2, yb), (cx+w*fw/2, yb), (cx, yb-h*0.48)], fill=color)
    d.rectangle([cx-h*0.03, base_y, cx+h*0.03, base_y+h*0.08], fill=color)

def stars(d, w, h, n, seed, ymax=0.75):
    rng = random.Random(seed)
    for _ in range(n):
        x, y = rng.uniform(0, w), rng.uniform(0, h*ymax)
        r = rng.choice([1, 1, 1.6, 2.4]) * S/2
        a = rng.randint(90, 230)
        d.ellipse([x-r, y-r, x+r, y+r], fill=(255, 244, 214, a))

def hills(d, w, h, base, amp, color, seed):
    rng = random.Random(seed)
    ph = [rng.uniform(0, 6.28) for _ in range(3)]
    pts = []
    for x in range(0, w+1, 8*S):
        y = base + amp*(0.55*math.sin(x/w*5+ph[0]) + 0.3*math.sin(x/w*11+ph[1])
                        + 0.15*math.sin(x/w*23+ph[2]))
        pts.append((x, y))
    d.polygon(pts + [(w, h), (0, h)], fill=color)

def vignette(img, strength=90):
    w, h = img.size
    v = Image.new("L", (w, h), 0)
    dv = ImageDraw.Draw(v)
    dv.ellipse([-w*0.25, -h*0.25, w*1.25, h*1.25], fill=255)
    v = v.filter(ImageFilter.GaussianBlur(w*0.16))
    black = Image.new("RGBA", (w, h), (5, 3, 12, strength))
    img.paste(black, (0, 0), Image.eval(v, lambda p: 255-p))

GOLD, TEAL, EMBER = (255, 190, 74), (64, 224, 196), (255, 102, 56)
CREAM, TRIM = (255, 240, 200), (212, 164, 74)

# ---------------- ICON 512 ----------------
def make_icon():
    W = H = 512*S
    img = grad(W, H, [(0, (18, 14, 44)), (0.55, (52, 26, 72)), (1, (96, 38, 62))]).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    stars(d, W, H, 90, seed=9)
    glow(img, W//2, int(H*0.54), int(W*0.42), (255, 170, 80), alpha=70)
    d = ImageDraw.Draw(img, "RGBA")
    hills(d, W, H, H*0.90, H*0.03, (24, 20, 44, 255), seed=3)
    hills(d, W, H, H*0.96, H*0.025, (14, 12, 30, 255), seed=5)
    for fx, fh in [(0.06, 0.16), (0.13, 0.11), (0.94, 0.16), (0.87, 0.11)]:
        pine(d, W*fx, H*0.99, H*fh, (10, 26, 30, 255))
    # nine-diamond oath ring
    cx, cy, R = W/2, H*0.545, W*0.415
    d.ellipse([cx-R, cy-R, cx+R, cy+R], outline=TRIM+(200,), width=3*S)
    d.ellipse([cx-R*0.93, cy-R*0.93, cx+R*0.93, cy+R*0.93], outline=TRIM+(70,), width=1*S)
    for i in range(9):
        a = -math.pi/2 + i*2*math.pi/9
        x, y = cx+R*math.cos(a), cy+R*math.sin(a)
        big = (i == 0)
        diamond(d, x, y, (17 if big else 12)*S, (255, 214, 110) if big else TRIM,
                outline=(30, 20, 40), width=2*S)
    # black-glass crown above central lantern, inside ring top
    crown(d, cx, H*0.245, W*0.34, H*0.115)
    # three lanterns: Dawnlight centre-large, Wildheart left, Duskfire right
    lantern(img, W*0.235, H*0.66, W*0.185, H*0.26, TEAL, (220, 255, 246))
    lantern(img, W*0.765, H*0.66, W*0.185, H*0.26, EMBER, (255, 232, 200))
    lantern(img, W*0.50, H*0.60, W*0.27, H*0.38, GOLD, (255, 250, 225))
    vignette(img, 70)
    return img.convert("RGB").resize((512, 512), Image.LANCZOS)

# ---------------- FEATURE 1024x500 ----------------
def letterspaced(d, cx, y, text, font, fill, tracking, stroke=0, stroke_fill=(20, 12, 28)):
    widths = [d.textlength(ch, font=font) for ch in text]
    total = sum(widths) + tracking*(len(text)-1)
    x = cx - total/2
    for ch, wd in zip(text, widths):
        d.text((x, y), ch, font=font, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
        x += wd + tracking
    return total

def make_feature():
    W, H = 1024*S, 500*S
    img = grad(W, H, [(0, (16, 12, 42)), (0.5, (58, 28, 76)), (0.82, (140, 56, 74)), (1, (196, 96, 70))]).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    stars(d, W, H, 170, seed=17, ymax=0.6)
    # pale moon upper-right, black-glass crown silhouetted before it
    mx, my, mr = W*0.875, H*0.255, H*0.20
    glow(img, mx, my, mr*1.7, (255, 226, 170), alpha=80)
    d = ImageDraw.Draw(img, "RGBA")
    d.ellipse([mx-mr, my-mr, mx+mr, my+mr], fill=(250, 230, 186, 255))
    for fx, fy, fr in [(-0.35, -0.2, 0.16), (0.3, 0.35, 0.12), (0.45, -0.4, 0.09)]:
        d.ellipse([mx+fx*mr-fr*mr, my+fy*mr-fr*mr, mx+fx*mr+fr*mr, my+fy*mr+fr*mr],
                  fill=(238, 210, 160, 160))
    crown(d, mx, my+H*0.07, W*0.17, H*0.145)
    # distant castle silhouette, left
    castle = (26, 20, 48, 255)
    bx, by = W*0.028, H*0.82
    d.rectangle([bx, by-H*0.30, bx+W*0.20, by], fill=castle)
    for fx, tw, th in [(0.0, 0.045, 0.46), (0.078, 0.055, 0.56), (0.155, 0.045, 0.42)]:
        tx = bx+W*fx
        d.rectangle([tx, by-H*th, tx+W*tw, by], fill=castle)
        d.polygon([(tx-W*0.008, by-H*th), (tx+W*tw+W*0.008, by-H*th),
                   (tx+W*tw/2, by-H*(th+0.11))], fill=(88, 34, 58, 255))
        d.polygon([(tx+W*tw/2, by-H*(th+0.11)), (tx+W*tw/2+W*0.028, by-H*(th+0.085)),
                   (tx+W*tw/2, by-H*(th+0.06))], fill=(255, 190, 74, 255))
    rng = random.Random(4)
    for _ in range(16):
        wx, wy = bx+rng.uniform(0.01, 0.185)*W, by-rng.uniform(0.05, 0.38)*H
        d.rounded_rectangle([wx, wy, wx+7*S, wy+11*S], radius=3*S, fill=(255, 205, 110, 235))
    # hills + pine forest
    hills(d, W, H, H*0.80, H*0.035, (44, 30, 66, 255), seed=7)
    hills(d, W, H, H*0.90, H*0.03, (22, 18, 42, 255), seed=11)
    rng = random.Random(23)
    for _ in range(46):
        x = rng.uniform(0, W)
        pine(d, x, H*rng.uniform(0.97, 1.02), H*rng.uniform(0.10, 0.24), (12, 24, 34, 255))
    # soft darkening behind title for legibility
    glow(img, W//2, int(H*0.42), int(W*0.34), (10, 6, 24), alpha=105)
    # title
    d = ImageDraw.Draw(img, "RGBA")
    f_title = ImageFont.truetype(SERIF, 106*S)
    letterspaced(d, W*0.485, H*0.175, "ELDMERE", f_title, (0, 0, 0, 0), 10*S)  # measure pass no-op
    # gold-gradient title via mask
    mask = Image.new("L", (W, H), 0)
    dm = ImageDraw.Draw(mask)
    letterspaced(dm, W*0.485, H*0.175, "ELDMERE", f_title, 255, 10*S, stroke=2*S, stroke_fill=255)
    gold = grad(W, H, [(0, (255, 236, 170)), (0.55, (244, 190, 92)), (1, (196, 128, 44))]).convert("RGBA")
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ds = ImageDraw.Draw(shadow)
    letterspaced(ds, W*0.485+3*S, H*0.175+4*S, "ELDMERE", f_title, (12, 6, 20, 200), 10*S)
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(3*S)))
    img.paste(gold, (0, 0), mask)
    d = ImageDraw.Draw(img, "RGBA")
    # divider: rule + nine mini diamonds, centre one large
    dy = H*0.545
    d.line([(W*0.30, dy), (W*0.44, dy)], fill=TRIM+(220,), width=2*S)
    d.line([(W*0.56, dy), (W*0.70, dy)], fill=TRIM+(220,), width=2*S)
    for i in range(9):
        x = W/2 + (i-4)*W*0.021
        diamond(d, x, dy, (11 if i == 4 else 7)*S,
                (255, 214, 110) if i == 4 else TRIM, outline=(30, 20, 40), width=S)
    f_sub = ImageFont.truetype(SERIF_B, 44*S)
    letterspaced(d, W/2, H*0.59, "THE NINTH OATH", f_sub, CREAM+(255,), 14*S,
                 stroke=2*S, stroke_fill=(24, 14, 34, 255))
    # three lanterns on posts along the foreground
    for fx, col, core, sc in [(0.14, TEAL, (220, 255, 246), 0.85),
                              (0.50, GOLD, (255, 250, 225), 1.0),
                              (0.86, EMBER, (255, 232, 200), 0.85)]:
        px, py = W*fx, H*0.915
        d = ImageDraw.Draw(img, "RGBA")
        d.rectangle([px-3*S, py, px+3*S, H], fill=(16, 12, 28, 255))
        lantern(img, px, py-H*0.055*sc, W*0.056*sc, H*0.145*sc, col, core)
    vignette(img, 60)
    return img.convert("RGB").resize((1024, 500), Image.LANCZOS)

if __name__ == "__main__":
    import os
    out = os.path.dirname(os.path.abspath(__file__))
    make_icon().save(os.path.join(out, "eldmere-icon-512.png"))
    make_feature().save(os.path.join(out, "eldmere-feature-1024x500.png"))
    print("done")
