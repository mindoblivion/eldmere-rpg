#!/usr/bin/env python3
"""Eldmere: Amazon Appstore icons (Pillow only, no external assets).

Amazon Appstore requires two PNG icons with an alpha channel:
  - small icon 114x114  -> store-icon-114.png
  - large icon 512x512  -> store-icon-512.png
Both derive from store-icon-512.png, which stays the single source of truth
for the store icon art. Re-run after the 512 icon changes:
    python3 generate_amazon_icons.py
"""
import os
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
src_path = os.path.join(here, "store-icon-512.png")
img = Image.open(src_path).convert("RGBA")
# Keep the 512 large icon RGBA so the alpha channel is present (Amazon's
# "PNG with transparency" rule); the art itself is fully opaque.
img.save(src_path, optimize=True)
img.resize((114, 114), Image.LANCZOS).save(
    os.path.join(here, "store-icon-114.png"), optimize=True
)
print("wrote store-icon-512.png (RGBA) and store-icon-114.png")
