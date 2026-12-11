"""Render one prop from 8 directions and pack the frames into a sprite sheet.

Run from the repo root, with the same library path as render_prop.py:

  tools/bpy313/bin/python art/blender/render_rotations.py hand_cart 512

The frames and the sheet land in art/blender/out/rotations/. Nothing is shipped:
the drawing code in GameCanvas.tsx is a single billboard, so it has no facing
pick yet. This script is the art half of that job.
"""

import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import render_prop as rp  # noqa: E402  (needs the path first)


def pack_sheet(name, size, frames):
    """Copy the frames into one 4x2 sheet, in order."""
    sheet = bpy.data.images.new("sheet", width=size * 4, height=size * 2, alpha=True)
    pixels = list(sheet.pixels)
    for index, path in enumerate(frames):
        img = bpy.data.images.load(path)
        px = list(img.pixels)
        col = index % 4
        row = 1 - index // 4  # image rows run bottom-up
        # Sheet index is (row * size + y) * sheet_width * 4 + column * size * 4.
        sheet_width = size * 4
        for y in range(size):
            src = y * size * 4
            dst = ((row * size + y) * sheet_width + col * size) * 4
            pixels[dst:dst + size * 4] = px[src:src + size * 4]
        bpy.data.images.remove(img)
    sheet.pixels = pixels
    out = os.path.join(rp.ROOT, "art", "blender", "out", "rotations", f"{name}_sheet.png")
    sheet.filepath_raw = out
    sheet.file_format = "PNG"
    sheet.save()
    print("SHEET", out)


def main():
    argv = sys.argv[1:]
    name = argv[0] if argv else "hand_cart"
    size = int(argv[1]) if len(argv) > 1 else 512
    frames = []
    for i in range(8):
        rp.reset()
        rp.BUILDERS[name]()
        for obj in list(bpy.context.scene.objects):
            if obj.type == "MESH":
                obj.rotation_euler[2] += math.radians(45 * i)
        rp.setup_camera_and_light()
        frames.append(rp.render(f"{name}_rot{i}", size))
    pack_sheet(name, size, frames)


main()
