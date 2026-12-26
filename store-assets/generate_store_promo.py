#!/usr/bin/env python3
"""Eldmere store promo art — Lantern Pine compositions (2026-12-25).

100% original, procedurally drawn with Pillow: dusk gradient, pine
silhouettes, the Concord of Three Lanterns, a hooded hero and boss
silhouettes, plus honest UI-style panels for the Boss Codex / cottage
trophy scenes. These are HEADLESS PROMO COMPOSITIONS, not device
screenshots and not Playwright captures of the built game — see
store-assets/README.md. Fonts: Noto Serif Display / Noto Sans
(SIL OFL 1.1, system fonts). Run oxipng -o 4 --strip safe afterwards.

Outputs (next to this script):
  feature-graphic-1024x500.png        1024x500  Play feature graphic
  screenshots/promo-01-title.png      1920x1080 landscape (game is landscape-locked)
  screenshots/promo-02-boss-codex.png 1920x1080
  screenshots/promo-03-cottage-trophy.png
  screenshots/promo-04-village.png
"""
from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
SERIF = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Bold.ttf"
SANS = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
SANS_R = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"

# Lantern Pine palette
SKY_TOP, SKY_MID, SKY_LOW = (24, 18, 48), (58, 32, 74), (122, 62, 66)
PINE_FAR, PINE_NEAR, GROUND = (34, 44, 58), (16, 28, 30), (12, 20, 18)
GOLD, TEAL, EMBER = (240, 190, 90), (99, 199, 178), (240, 120, 70)
CREAM, MUTED = (245, 232, 205), (190, 180, 165)
PANEL, PANEL_EDGE = (14, 22, 18), (185, 138, 78)


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def sky(w: int, h: int) -> Image.Image:
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    bands = 28  # posterized bands: flat colour compresses far better
    for i in range(bands):
        t = i / (bands - 1)
        if t < 0.55:
            a, b, u = SKY_TOP, SKY_MID, t / 0.55
        else:
            a, b, u = SKY_MID, SKY_LOW, (t - 0.55) / 0.45
        col = tuple(int(a[k] + (b[k] - a[k]) * u) for k in range(3))
        d.rectangle([0, int(h * i / bands), w, int(h * (i + 1) / bands) + 1], fill=col)
    rng = random.Random(42)
    for _ in range(w // 6):
        x, y = rng.randrange(w), rng.randrange(int(h * 0.55))
        r = rng.choice([1, 1, 2])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(230, 225, 210))
    # moon
    mx, my, mr = int(w * 0.82), int(h * 0.20), int(h * 0.085)
    d.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=(238, 230, 205))
    d.ellipse([mx - mr - int(mr * 0.45), my - mr, mx + mr - int(mr * 0.45), my + mr],
              fill=tuple(int(SKY_TOP[k] + (SKY_MID[k] - SKY_TOP[k]) * 0.35) for k in range(3)))
    return img


def pine(d: ImageDraw.ImageDraw, x: int, base: int, height: int, col) -> None:
    w = height * 0.34
    d.rectangle([x - height * 0.02, base - height * 0.12, x + height * 0.02, base], fill=col)
    for i in range(4):
        ty = base - height * (0.10 + 0.22 * i)
        tw = w * (1 - 0.20 * i)
        d.polygon([(x - tw / 2, ty), (x + tw / 2, ty), (x, ty - height * 0.34)], fill=col)


def forest(img: Image.Image, horizon: float = 0.86) -> None:
    w, h = img.size
    d = ImageDraw.Draw(img)
    base = int(h * horizon)
    rng = random.Random(7)
    for i in range(46):  # far layer
        x = int(w * i / 45) + rng.randrange(-14, 15)
        pine(d, x, base + rng.randrange(-4, 6), int(h * rng.uniform(0.20, 0.34)), PINE_FAR)
    d.rectangle([0, base, w, h], fill=GROUND)
    for i in range(30):  # near layer
        x = int(w * i / 29) + rng.randrange(-18, 19)
        pine(d, x, h + 6, int(h * rng.uniform(0.30, 0.48)), PINE_NEAR)


def lantern(d: ImageDraw.ImageDraw, cx: int, cy: int, r: int, col) -> None:
    for rr, alpha in [(r * 3, 26), (r * 2, 44), (int(r * 1.4), 70)]:
        glow = Image.new("RGBA", (rr * 2, rr * 2), (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse([0, 0, rr * 2, rr * 2], fill=col + (alpha,))
        d._image.paste(Image.alpha_composite(
            d._image.crop((cx - rr, cy - rr, cx + rr, cy + rr)).convert("RGBA"), glow).convert("RGB"),
            (cx - rr, cy - rr))
    d.line([cx, cy - r * 3, cx, cy - r], fill=(20, 16, 12), width=max(2, r // 6))
    d.polygon([(cx - r, cy - r), (cx + r, cy - r), (cx + int(r * 0.7), cy + r), (cx - int(r * 0.7), cy + r)],
              fill=(28, 22, 18), outline=GOLD)
    d.ellipse([cx - int(r * 0.45), cy - int(r * 0.6), cx + int(r * 0.45), cy + int(r * 0.6)], fill=col)
    d.rectangle([cx - int(r * 0.7), cy + r, cx + int(r * 0.7), cy + int(r * 1.25)], fill=(28, 22, 18))


def three_lanterns(d: ImageDraw.ImageDraw, cx: int, cy: int, r: int) -> None:
    lantern(d, cx - r * 4, cy + int(r * 0.5), int(r * 0.8), TEAL)
    lantern(d, cx + r * 4, cy + int(r * 0.5), int(r * 0.8), EMBER)
    lantern(d, cx, cy, r, GOLD)
    # oath ring with nine diamonds
    rr = r * 5
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(185, 138, 78), width=max(2, r // 7))
    for i in range(9):
        a = -math.pi / 2 + i * 2 * math.pi / 9
        x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        s = r * (0.42 if i == 0 else 0.28)
        d.polygon([(x, y - s), (x + s * 0.7, y), (x, y + s), (x - s * 0.7, y)], fill=GOLD)


def hero(d: ImageDraw.ImageDraw, cx: int, base: int, h: int) -> None:
    """Hooded hero silhouette with sword and lantern."""
    col = (10, 12, 16)
    d.polygon([(cx - h * 0.16, base), (cx - h * 0.10, base - h * 0.62),
               (cx + h * 0.10, base - h * 0.62), (cx + h * 0.16, base)], fill=col)  # cloak
    d.ellipse([cx - h * 0.09, base - h * 0.82, cx + h * 0.09, base - h * 0.60], fill=col)  # hood
    d.polygon([(cx - h * 0.10, base - h * 0.78), (cx, base - h * 0.94), (cx + h * 0.10, base - h * 0.78)], fill=col)
    d.line([cx + h * 0.08, base - h * 0.55, cx + h * 0.34, base - h * 0.30], fill=col, width=int(h * 0.05))  # arm
    sx, sy = cx + int(h * 0.34), base - int(h * 0.30)
    d.line([sx, sy, sx + int(h * 0.30), sy - int(h * 0.34)], fill=(210, 215, 220), width=int(h * 0.035))  # blade
    d.line([sx - int(h * 0.05), sy + int(h * 0.05), sx + int(h * 0.05), sy - int(h * 0.05)], fill=GOLD, width=int(h * 0.04))
    lantern(d, cx - int(h * 0.26), base - int(h * 0.42), int(h * 0.07), GOLD)


def dragon(d: ImageDraw.ImageDraw, cx: int, cy: int, s: int) -> None:
    col = (14, 10, 18)
    d.polygon([(cx - s, cy + s * 0.4), (cx - s * 0.2, cy - s * 0.1), (cx + s * 0.5, cy - s * 0.05),
               (cx + s * 0.9, cy - s * 0.45), (cx + s * 1.05, cy - s * 0.15), (cx + s * 0.6, cy + s * 0.35),
               (cx, cy + s * 0.55)], fill=col)  # body/head
    d.polygon([(cx - s * 0.1, cy - s * 0.05), (cx - s * 0.75, cy - s * 0.95), (cx + s * 0.15, cy - s * 0.55),
               (cx + s * 0.35, cy - s * 0.85), (cx + s * 0.45, cy - s * 0.1)], fill=col)  # wing
    d.polygon([(cx - s, cy + s * 0.4), (cx - s * 1.5, cy + s * 0.75), (cx - s * 0.7, cy + s * 0.6)], fill=col)  # tail
    d.ellipse([cx + s * 0.78, cy - s * 0.34, cx + s * 0.88, cy - s * 0.24], fill=EMBER)  # eye


def text_center(d, cx, y, s, fnt, fill=CREAM):
    d.text((cx, y), s, font=fnt, fill=fill, anchor="ma")


def caption_bar(img: Image.Image, title: str, sub: str) -> None:
    w, h = img.size
    d = ImageDraw.Draw(img)
    bh = int(h * 0.16)
    d.rectangle([0, h - bh, w, h], fill=(10, 14, 12))
    d.line([0, h - bh, w, h - bh], fill=PANEL_EDGE, width=3)
    text_center(d, w // 2, h - bh + int(bh * 0.14), title, font(SERIF, int(bh * 0.36)), GOLD)
    text_center(d, w // 2, h - bh + int(bh * 0.58), sub, font(SANS_R, int(bh * 0.24)), MUTED)


def panel(d, box, title=None):
    d.rounded_rectangle(box, radius=18, fill=PANEL, outline=PANEL_EDGE, width=3)
    if title:
        d.text((box[0] + 28, box[1] + 18), title, font=font(SERIF, 40), fill=GOLD)


def feature() -> Image.Image:
    w, h = 1024, 500
    img = sky(w, h)
    forest(img, 0.88)
    d = ImageDraw.Draw(img)
    dragon(d, int(w * 0.80), int(h * 0.34), 95)
    hero(d, int(w * 0.16), int(h * 0.94), 210)
    three_lanterns(d, w // 2, int(h * 0.34), 26)
    text_center(d, w // 2, int(h * 0.66), "ELDMERE", font(SERIF, 92), CREAM)
    text_center(d, w // 2, int(h * 0.66) + 100, "T H E   N I N T H   O A T H", font(SANS, 30), GOLD)
    return img


def shot_title() -> Image.Image:
    w, h = 1920, 1080
    img = sky(w, h)
    forest(img, 0.84)
    d = ImageDraw.Draw(img)
    dragon(d, int(w * 0.78), int(h * 0.30), 190)
    hero(d, int(w * 0.20), int(h * 0.86), 430)
    three_lanterns(d, w // 2, int(h * 0.30), 52)
    text_center(d, w // 2, int(h * 0.56), "ELDMERE", font(SERIF, 170), CREAM)
    text_center(d, w // 2, int(h * 0.56) + 185, "T H E   N I N T H   O A T H", font(SANS, 54), GOLD)
    caption_bar(img, "A cute fantasy RPG that plays offline",
                "Three lanterns. Nine oaths. One Hollow King.")
    return img


def shot_codex() -> Image.Image:
    w, h = 1920, 1080
    img = sky(w, h)
    forest(img, 0.84)
    d = ImageDraw.Draw(img)
    panel(d, [180, 90, w - 180, int(h * 0.80)], "Boss Codex  ·  3/13 defeated")
    rows = [("Malakor, the Skeletal Warlord", "Combat 22 · trophy on display", GOLD, True),
            ("Grimjaw, the Goblin Warlord", "Combat 45 · lore + tactic unlocked", TEAL, True),
            ("Embermaw the Cinderwyrm", "Combat 60 · lore + tactic unlocked", EMBER, True),
            ("Undiscovered boss", "The deep Emberwilds…", MUTED, False),
            ("Undiscovered boss", "Theatre of Thorns…", MUTED, False)]
    y = 190
    for name, sub, col, known in rows:
        d.rounded_rectangle([230, y, w - 230, y + 104], radius=12,
                            fill=(18, 28, 22), outline=(60, 80, 64), width=2)
        lantern(d, 300, y + 52, 26, col if known else (90, 90, 90))
        d.text((370, y + 16), name, font=font(SANS, 40), fill=CREAM if known else MUTED)
        d.text((370, y + 62), sub, font=font(SANS_R, 30), fill=MUTED)
        y += 122
    caption_bar(img, "Every boss you fell joins the Codex",
                "Lore, tactics and a trophy for your cottage — thirteen Codex bosses to hunt.")
    return img


def shot_cottage() -> Image.Image:
    w, h = 1920, 1080
    img = sky(w, h)
    forest(img, 0.84)
    d = ImageDraw.Draw(img)
    # cottage silhouette
    cx, base = int(w * 0.30), int(h * 0.84)
    d.rectangle([cx - 300, base - 330, cx + 300, base], fill=(26, 20, 18))
    d.polygon([(cx - 350, base - 330), (cx + 350, base - 330), (cx, base - 560)], fill=(16, 12, 14))
    for wx in (cx - 190, cx + 120):
        d.rectangle([wx, base - 260, wx + 90, base - 160], fill=GOLD)
    d.rectangle([cx - 45, base - 220, cx + 45, base], fill=(12, 10, 10))
    lantern(d, cx + 90, base - 300, 30, GOLD)
    hero(d, cx + 430, base, 330)
    panel(d, [int(w * 0.56), 120, w - 140, int(h * 0.80)], "Hero's Cottage · Trophy Hall")
    px = int(w * 0.56) + 50
    # trophy cup
    tx, ty = px + 90, 330
    d.polygon([(tx - 70, ty - 90), (tx + 70, ty - 90), (tx + 42, ty + 30), (tx - 42, ty + 30)],
              fill=GOLD, outline=(120, 86, 40))
    d.arc([tx - 115, ty - 95, tx - 30, ty + 5], 90, 270, fill=GOLD, width=12)
    d.arc([tx + 30, ty - 95, tx + 115, ty + 5], 270, 90, fill=GOLD, width=12)
    d.rectangle([tx - 14, ty + 30, tx + 14, ty + 80], fill=GOLD)
    d.rectangle([tx - 60, ty + 80, tx + 60, ty + 104], fill=(120, 86, 40))
    d.text((px + 220, 250), "Malakor's Cracked", font=font(SANS, 44), fill=CREAM)
    d.text((px + 220, 305), "War-Helm", font=font(SANS, 44), fill=CREAM)
    d.text((px + 220, 370), "On display · tap a trophy to swap it", font=font(SANS_R, 32), fill=MUTED)
    for i, name in enumerate(["Grimjaw's Iron Jaw-Trap", "Embermaw's Cinder Scale"]):
        yy = 480 + i * 92
        d.rounded_rectangle([px, yy, w - 190, yy + 72], radius=12, fill=(18, 28, 22),
                            outline=(60, 80, 64), width=2)
        d.text((px + 28, yy + 16), name, font=font(SANS, 36), fill=CREAM)
    caption_bar(img, "Display your boss trophies at home",
                "Build rooms, craft furniture, and put your victories on the plinth.")
    return img


def shot_village() -> Image.Image:
    w, h = 1920, 1080
    img = sky(w, h)
    forest(img, 0.80)
    d = ImageDraw.Draw(img)
    base = int(h * 0.80)
    for i, (hx, hw, hh) in enumerate([(240, 300, 240), (640, 260, 200), (1280, 320, 260), (1620, 240, 190)]):
        d.rectangle([hx, base - hh, hx + hw, base], fill=(30, 24, 22))
        d.polygon([(hx - 30, base - hh), (hx + hw + 30, base - hh), (hx + hw // 2, base - hh - 130)],
                  fill=(18, 14, 16))
        d.rectangle([hx + hw // 2 - 34, base - 120, hx + hw // 2 + 34, base], fill=(14, 11, 11))
        d.rectangle([hx + 36, base - hh + 50, hx + 96, base - hh + 110], fill=GOLD)
        lantern(d, hx + hw - 40, base - hh + 90, 22, [TEAL, GOLD, EMBER, GOLD][i])
    hero(d, w // 2, int(h * 0.86), 380)
    three_lanterns(d, w // 2, int(h * 0.22), 44)
    caption_bar(img, "Brindle, Starter Isle and beyond",
                "21 quests, 27 skills, three factions — and a clear next step, always.")
    return img


def main() -> None:
    (HERE / "screenshots").mkdir(exist_ok=True)
    outputs = {
        "feature-graphic-1024x500.png": feature(),
        "screenshots/promo-01-title.png": shot_title(),
        "screenshots/promo-02-boss-codex.png": shot_codex(),
        "screenshots/promo-03-cottage-trophy.png": shot_cottage(),
        "screenshots/promo-04-village.png": shot_village(),
    }
    for rel, img in outputs.items():
        path = HERE / rel
        img.save(path, "PNG", optimize=True)
        print(f"{rel}: {img.size[0]}x{img.size[1]} {path.stat().st_size} B")


if __name__ == "__main__":
    main()
