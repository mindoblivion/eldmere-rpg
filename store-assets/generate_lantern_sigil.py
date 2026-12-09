#!/usr/bin/env python3
"""Eldmere oath-sigil pixel sprite: 32x32, 2 frames, drawn pixel-by-pixel.

Concord of Three Lanterns inside the gold oath ring with nine diamonds
(matches eldmere-icon-512.png design). Writes a Pixelorama .pxo source;
PNG/GIF exports are produced by Pixelorama's headless CLI (see README),
not by this script. 100% original art.
"""
import io, json, math, os, zipfile, copy
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PXO = os.path.join(HERE, "eldmere-lantern-sigil.pxo")
TEMPLATE = os.path.expanduser("~/workspace/tools/pixelorama/smoke/example_animated.pxo")
W = H = 32

GOLD = (232, 184, 75, 255); GOLD_D = (160, 116, 40, 255); GOLD_L = (255, 226, 140, 255)
IRON = (52, 44, 64, 255); IRON_D = (34, 28, 44, 255)
DAWN = (255, 176, 64, 255); DAWN_L = (255, 240, 190, 255)
TEAL = (64, 224, 200, 255); TEAL_L = (200, 255, 244, 255)
EMBER = (255, 104, 52, 255); EMBER_L = (255, 206, 160, 255)
GLOW = (255, 200, 90, 55)

def px(im, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        im.putpixel((x, y), c)

def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(im, x, y, c)

def lantern(im, cx, top, body, core, tall):
    """Small hanging lantern centred on cx, cap at `top`. Body 7 wide."""
    px(im, cx, top - 1, GOLD_D)                              # hook
    rect(im, cx - 2, top, cx + 2, top, IRON)                 # cap
    rect(im, cx - 3, top + 1, cx + 3, top + 1, IRON_D)       # cap brim
    for y in range(top + 2, top + 8):                        # cage sides
        px(im, cx - 3, y, IRON); px(im, cx + 3, y, IRON)
    rect(im, cx - 2, top + 2, cx + 2, top + 7, body)         # glass
    fy = top + (3 if tall else 4)                            # flame
    rect(im, cx - 1, fy, cx + 1, top + 6, core)
    px(im, cx, fy - 1, core)
    rect(im, cx - 3, top + 8, cx + 3, top + 8, IRON_D)       # base
    px(im, cx, top + 9, GOLD)                                # finial

def frame(tall):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # soft glow behind central lantern (frame 2 = brighter/wider)
    r = 8 if tall else 7
    for y in range(H):
        for x in range(W):
            if (x - 15.5) ** 2 + (y - 15.5) ** 2 <= r * r:
                px(im, x, y, GLOW)
    # oath ring
    for a in range(360):
        t = math.radians(a)
        x, y = round(15.5 + 14.5 * math.cos(t)), round(15.5 + 14.5 * math.sin(t))
        px(im, x, y, GOLD if math.sin(t) < 0.3 else GOLD_D)
    # nine diamonds on the ring, top one enlarged
    for i in range(9):
        t = math.radians(-90 + i * 40)
        x, y = round(15.5 + 14.5 * math.cos(t)), round(15.5 + 14.5 * math.sin(t))
        if i == 0:
            for dx, dy in [(0,-2),(-1,-1),(0,-1),(1,-1),(-2,0),(-1,0),(0,0),(1,0),(2,0),
                           (-1,1),(0,1),(1,1),(0,2)]:
                px(im, x + dx, y + dy, GOLD_L)
            px(im, x, y, (255, 255, 255, 255))
        else:
            for dx, dy in [(0,-1),(-1,0),(0,0),(1,0),(0,1)]:
                px(im, x + dx, y + dy, GOLD_L)
    # three lanterns: Wildheart teal left, Dawnlight gold centre, Duskfire ember right
    lantern(im, 7, 17, TEAL, TEAL_L, not tall)
    lantern(im, 24, 17, EMBER, EMBER_L, tall)
    lantern(im, 16, 10, DAWN, DAWN_L, tall)
    return im

frames = [frame(False), frame(True)]

with zipfile.ZipFile(TEMPLATE) as z:
    data = json.loads(z.read("data.json"))
layer = copy.deepcopy(data["layers"][0]); layer["effects"] = []; layer["name"] = "Oath Sigil"
data.update({
    "size_x": W, "size_y": H, "fps": 4.0, "current_frame": 0, "current_layer": 0,
    "layers": [layer], "palettes": [], "project_current_palette_name": "",
    "tags": [{"name": "flicker", "from": 1, "to": 2, "color": "(0.9, 0.72, 0.29, 1.0)",
              "user_data": "", "metadata": {}}],
    "tilesets": [], "reference_images": [], "brushes": [],
    "symmetry_points": [W - 1.0, H - 1.0],
    "tile_mode_x_basis_x": W, "tile_mode_x_basis_y": 0,
    "tile_mode_y_basis_x": 0, "tile_mode_y_basis_y": H,
    "pixelorama_version": "v1.2.4-stable",
    "frames": [{"cels": [{"image_size": f"Vector2i({W}, {H})", "metadata": {},
                          "offset": "(0, 0)", "opacity": 1.0,
                          "ui_color": "(0.0, 0.0, 0.0, 0.0)", "z_index": 0}],
                "duration": 1.0, "metadata": {}} for _ in frames],
})
ep = data.get("export_profile", {}); ep["directory_path"] = '""'; ep["file_name"] = '"eldmere-lantern-sigil"'
data["export_profile"] = ep

buf = io.BytesIO(); frames[0].save(buf, "PNG")
with zipfile.ZipFile(PXO, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("data.json", json.dumps(data))
    z.writestr("mimetype", "application/x-pixelorama")
    z.writestr("preview.png", buf.getvalue())
    for i, im in enumerate(frames, 1):
        z.writestr(f"image_data/frames/{i}/layer_1", im.tobytes())
        z.writestr(f"image_data/frames/{i}/indices_layer_1", b"\x00")
print(PXO, os.path.getsize(PXO), "bytes")
