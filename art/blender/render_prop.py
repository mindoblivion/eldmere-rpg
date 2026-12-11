"""Render a game prop to a transparent PNG, headless, and print its PROP_DEFS values.

Run from the repo root:
  tools/bpy313/bin/python art/blender/render_prop.py street_lamp 512

Blender is installed as the `bpy` Python module (see tools/README-blender.md).
The camera is orthographic at 45 degrees yaw and about 42 degrees down, which
matches the look of the existing props in GameCanvas.tsx. Output goes to
art/blender/out/ unless you pass --out.

The last line printed is a ready PROP_DEFS entry: anchorX, anchorY and
drawWidthTiles are measured from the rendered alpha, not guessed.
"""

import json
import math
import os
import sys

import bpy
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# Scratch by default: a test render must never overwrite a shipped prop.
# Pass --out web/src/assets/props only when the render is ready to ship.
OUT_DIR = os.path.join(ROOT, "art", "blender", "out")

ORTHO_SCALE = 1.5  # default; set per render by fit_camera()
CAM_DIR = Vector((2.0, -2.0, 2.6))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, roughness=0.65, metallic=0.0, emission=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission > 0:
        bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat


def add_cylinder(radius, depth, location, mat, vertices=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location)
    obj = bpy.context.object
    obj.data.materials.append(mat)
    return obj


def add_torus(major, minor, location, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=location)
    obj = bpy.context.object
    obj.data.materials.append(mat)
    return obj


def add_box(size, location, mat, rotation_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location, rotation=(0, 0, rotation_z))
    obj = bpy.context.object
    obj.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    return obj


def build_barrel():
    wood = material("wood", (0.42, 0.24, 0.12), 0.7)
    band = material("band", (0.35, 0.36, 0.38), 0.35, 0.8)
    body = add_cylinder(0.42, 0.86, (0, 0, 0.43), wood, vertices=24)
    for v in body.data.vertices:
        if abs(v.co.z) < 0.1:
            v.co.x *= 1.08
            v.co.y *= 1.08
    add_torus(0.44, 0.035, (0, 0, 0.20), band)
    add_torus(0.44, 0.035, (0, 0, 0.66), band)
    add_cylinder(0.40, 0.04, (0, 0, 0.87), wood, vertices=24)


def bevel(width=0.006):
    """Soft edges on every mesh so the piece does not look like a raw cube pile."""
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH" or obj.modifiers:
            continue
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width = width
        mod.segments = 2
        mod.limit_method = "ANGLE"


def build_street_lamp():
    """Short wooden post with an iron lantern. Amber glass so it reads at dusk."""
    stone = material("stone", (0.36, 0.35, 0.33), 0.85)
    iron = material("iron", (0.13, 0.13, 0.15), 0.45, 0.85)
    wood = material("post_wood", (0.29, 0.18, 0.10), 0.75)
    glass = material("lantern_glass", (1.0, 0.55, 0.12), 0.3, 0.0, emission=1.1)

    add_cylinder(0.21, 0.14, (0, 0, 0.07), stone, vertices=8)          # plinth
    add_cylinder(0.090, 0.92, (0, 0, 0.60), wood, vertices=12)         # post
    add_torus(0.11, 0.030, (0, 0, 1.06), iron)                         # collar
    add_box((0.36, 0.36, 0.045), (0, 0, 1.11), iron)                   # lantern floor
    add_box((0.26, 0.26, 0.28), (0, 0, 1.27), glass)                   # glass
    for dx in (-0.132, 0.132):
        for dy in (-0.132, 0.132):
            add_box((0.030, 0.030, 0.30), (dx, dy, 1.27), iron)        # corner bars
    add_box((0.36, 0.36, 0.045), (0, 0, 1.43), iron)                   # lantern cap
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.31, radius2=0.02, depth=0.20,
                                   location=(0, 0, 1.55), rotation=(0, 0, math.pi / 4))
    bpy.context.object.data.materials.append(iron)                     # roof
    bevel(0.005)



def build_well_stone():
    """Round stone well with a timber frame, a bucket and a shingled roof."""
    stone = material("well_stone", (0.38, 0.37, 0.34), 0.9)
    dark = material("well_water", (0.05, 0.08, 0.11), 0.2)
    wood = material("well_wood", (0.30, 0.19, 0.11), 0.75)
    tile = material("well_roof", (0.27, 0.15, 0.11), 0.65)
    rope = material("rope", (0.55, 0.45, 0.28), 0.85)

    add_cylinder(0.42, 0.40, (0, 0, 0.20), stone, vertices=14)         # wall
    add_cylinder(0.31, 0.02, (0, 0, 0.395), dark, vertices=14)         # water
    add_torus(0.40, 0.045, (0, 0, 0.42), stone)                        # rim
    for dx in (-0.39, 0.39):
        add_box((0.09, 0.09, 0.66), (dx, 0, 0.75), wood)               # frame posts on the rim
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.032, depth=0.86,
                                        location=(0, 0, 1.06), rotation=(0, math.pi / 2, 0))
    bpy.context.object.data.materials.append(wood)                     # axle
    add_cylinder(0.016, 0.30, (0, 0, 0.90), rope, vertices=6)          # rope
    add_cylinder(0.085, 0.14, (0, 0, 0.70), wood, vertices=10)         # bucket
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.55, radius2=0.03, depth=0.26,
                                   location=(0, 0, 1.20), rotation=(0, 0, math.pi / 4))
    bpy.context.object.data.materials.append(tile)                     # roof
    bevel(0.006)


def build_hand_cart():
    """Two-wheel timber cart with iron rims, a draw bar and a load of sacks."""
    wood = material("cart_wood", (0.40, 0.25, 0.13), 0.75)
    dark = material("cart_dark", (0.27, 0.16, 0.09), 0.8)
    iron = material("cart_iron", (0.16, 0.16, 0.18), 0.45, 0.8)
    sack = material("cart_sack", (0.62, 0.53, 0.36), 0.95)

    # add_box takes full size, so these numbers are twice the visible size.
    add_box((2.00, 1.24, 0.16), (0, 0, 0.50), wood)                 # bed
    for dx in (-0.47, 0.47):
        add_box((0.12, 1.28, 0.48), (dx, 0, 0.62), wood)            # side rails
    add_box((2.00, 0.12, 0.48), (0, 0.31, 0.62), dark)              # front board
    add_box((2.00, 0.12, 0.48), (0, -0.31, 0.62), dark)             # back board
    for dx in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.24, depth=0.06,
                                           location=(dx, 0, 0.24), rotation=(math.pi / 2, 0, 0))
        bpy.context.object.data.materials.append(wood)              # wheel
        bpy.ops.mesh.primitive_torus_add(major_radius=0.24, minor_radius=0.020,
                                        location=(dx, 0, 0.24), rotation=(math.pi / 2, 0, 0))
        bpy.context.object.data.materials.append(iron)              # rim
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.032, depth=0.88,
                                        location=(0, 0, 0.24), rotation=(0, math.pi / 2, 0))
    bpy.context.object.data.materials.append(iron)                  # axle
    for dx in (-0.32, 0.32):
        add_box((0.10, 1.24, 0.10), (dx, 0.58, 0.47), dark)         # draw shaft
    add_box((1.40, 0.10, 0.10), (0, 0.90, 0.47), dark)              # crossbar
    for cx, cy, cz, r in ((-0.17, 0.02, 0.60, 0.16), (0.19, -0.04, 0.59, 0.14), (0.02, 0.10, 0.72, 0.11)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(cx, cy, cz))
        obj = bpy.context.object
        obj.scale = (1.0, 1.0, 0.82)
        bpy.ops.object.transform_apply(scale=True)
        obj.data.materials.append(sack)
    bevel(0.006)


def build_signpost():
    """One post with two arrow boards that point left and right."""
    wood = material("sign_wood", (0.32, 0.21, 0.12), 0.8)
    board = material("sign_board", (0.55, 0.40, 0.22), 0.7)
    iron = material("sign_iron", (0.18, 0.18, 0.20), 0.5, 0.7)

    add_cylinder(0.11, 0.08, (0, 0, 0.04), iron, vertices=8)         # base
    add_cylinder(0.050, 1.15, (0, 0, 0.62), wood, vertices=10)       # post
    # The boards sit just in front of the post so they read as painted signs.
    # add_box takes full size, so these numbers are twice the visible size.
    add_box((1.24, 0.10, 0.36), (0.31, -0.05, 1.00), board)
    add_box((1.24, 0.10, 0.36), (-0.31, -0.05, 0.76), board)        # left board
    for cx, sign in ((0.70, 1), (-0.70, -1)):
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.115, radius2=0.0, depth=0.20,
                                       location=(cx, -0.05, 1.00 if sign > 0 else 0.76),
                                       rotation=(0, sign * math.pi / 2, 0))
        bpy.context.object.data.materials.append(board)              # arrow tip
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.085, radius2=0.0, depth=0.13,
                                   location=(0, 0, 1.26))
    bpy.context.object.data.materials.append(iron)                   # cap
    bevel(0.005)


def build_campfire():
    """Ring of low stones, crossed logs and a low ember glow."""
    stone = material("fire_stone", (0.34, 0.33, 0.31), 0.9)
    bark = material("fire_bark", (0.24, 0.15, 0.09), 0.9)
    ash = material("fire_ash", (0.10, 0.09, 0.08), 0.95)
    ember = material("fire_ember", (1.0, 0.38, 0.06), 0.4, 0.0, emission=1.8)

    add_cylinder(0.30, 0.02, (0, 0, 0.02), ash, vertices=12)         # ash bed
    for i in range(9):
        a = (i + 0.25) / 9 * math.tau
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.105,
                                             location=(math.cos(a) * 0.42, math.sin(a) * 0.42, 0.06))
        obj = bpy.context.object
        obj.scale = (1.05, 0.9, 0.62)
        bpy.ops.object.transform_apply(scale=True)
        obj.data.materials.append(stone)
    for i in range(4):
        a = i / 4 * math.pi + 0.25
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.050, depth=0.70,
                                           location=(math.cos(a) * 0.10, math.sin(a) * 0.10, 0.15),
                                           rotation=(math.radians(72), 0, a))
        bpy.context.object.data.materials.append(bark)
    for cx, cy, r in ((-0.04, 0.02, 0.085), (0.07, -0.03, 0.065), (-0.01, -0.08, 0.05)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(cx, cy, 0.10))
        obj = bpy.context.object
        obj.scale = (1.0, 1.0, 0.55)
        bpy.ops.object.transform_apply(scale=True)
        obj.data.materials.append(ember)
    bevel(0.004)


BUILDERS = {
    "barrel": build_barrel,
    "street_lamp": build_street_lamp,
    "well_stone": build_well_stone,
    "hand_cart": build_hand_cart,
    "signpost": build_signpost,
    "campfire": build_campfire,
}


def fit_camera():
    """Aim at the model's centre and size the frame so nothing is cut off."""
    global ORTHO_SCALE
    pts = []
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        for corner in obj.bound_box:
            pts.append(obj.matrix_world @ Vector(corner))
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    centre = (lo + hi) / 2

    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    direction = (centre - CAM_DIR).normalized()
    cam.location = centre
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    # Step the camera back so the style stays the same and the model stays in front.
    cam.location = centre - direction * 8.0

    rot = cam.rotation_euler.to_matrix()
    right, up = rot.col[0], rot.col[1]
    # Project the 8 bbox corners onto the camera's right/up axes.
    widths, heights = [], []
    for p in pts:
        d = p - centre
        widths.append(d.dot(right))
        heights.append(d.dot(up))
    w = max(widths) - min(widths)
    h = max(heights) - min(heights)
    ORTHO_SCALE = max(w, h) * 1.10
    cam_data.ortho_scale = ORTHO_SCALE
    # Re-centre on the projected middle so a lopsided model is still framed.
    shift = right * ((max(widths) + min(widths)) / 2) + up * ((max(heights) + min(heights)) / 2)
    cam.location = cam.location + shift


def setup_camera_and_light():
    fit_camera()

    key = bpy.data.lights.new("key", type="AREA")
    key.energy = 320
    key.size = 3.0
    key_obj = bpy.data.objects.new("key", key)
    key_obj.location = (2.2, -1.6, 3.4)
    bpy.context.collection.objects.link(key_obj)

    fill = bpy.data.lights.new("fill", type="AREA")
    fill.energy = 90
    fill.size = 4.0
    fill_obj = bpy.data.objects.new("fill", fill)
    fill_obj.location = (-2.4, -1.2, 1.8)
    bpy.context.collection.objects.link(fill_obj)

    rim = bpy.data.lights.new("rim", type="AREA")
    rim.energy = 160
    rim.size = 2.0
    rim_obj = bpy.data.objects.new("rim", rim)
    rim_obj.location = (-0.6, 2.6, 2.2)
    bpy.context.collection.objects.link(rim_obj)

    world = bpy.data.worlds.new("world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.05, 0.06, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    bpy.context.scene.world = world


def render(name, size):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, f"{name}.png")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("WROTE", path)
    return path


def measure(path):
    """Read the alpha of the saved PNG and turn it into PROP_DEFS numbers."""
    img = bpy.data.images.load(path)
    w, h = img.size
    px = list(img.pixels)
    min_x, max_x, min_y, max_y = w, -1, h, -1
    for y in range(h):
        row = y * w * 4
        for x in range(w):
            if px[row + x * 4 + 3] > 0.02:
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y
    if max_x < 0:
        print("EMPTY render: nothing visible")
        return
    anchor_x = ((min_x + max_x) / 2 + 0.5) / w
    # Image rows are bottom-up, so the lowest row is the sprite's foot.
    anchor_y = 1 - (min_y + 0.5) / h
    draw_w = (max_x - min_x + 1) / w * ORTHO_SCALE
    print("PROP_DEF " + json.dumps({
        "anchorX": round(anchor_x, 4),
        "anchorY": round(anchor_y, 4),
        "drawWidthTiles": round(draw_w, 3),
        "heightTiles": round((max_y - min_y + 1) / h * ORTHO_SCALE, 3),
    }))


def main():
    global OUT_DIR
    argv = sys.argv[1:]
    if "--out" in argv:
        OUT_DIR = os.path.join(ROOT, argv[argv.index("--out") + 1])
    args = [a for a in argv if not a.startswith("--") and a != sys.argv[sys.argv.index("--out") + 1]] if "--out" in argv else argv
    name = args[0] if args else "barrel"
    size = int(args[1]) if len(args) > 1 else 512
    reset()
    BUILDERS[name]()
    setup_camera_and_light()
    path = render(name, size)
    measure(path)


main()
