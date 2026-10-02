import struct
import json
import os
import math

def create_box_mesh(min_pt, max_pt, color):
    """
    Creates vertices (position, normal, color) and indices for a 3D box.
    min_pt: (x, y, z)
    max_pt: (x, y, z)
    color: (r, g, b) floats 0..1
    """
    x0, y0, z0 = min_pt
    x1, y1, z1 = max_pt
    r, g, b = color

    # 6 faces * 4 vertices = 24 vertices
    # Positions, Normals, Colors
    faces = [
        # Front (Z+)
        ([(x0,y0,z1), (x1,y0,z1), (x1,y1,z1), (x0,y1,z1)], (0, 0, 1)),
        # Back (Z-)
        ([(x1,y0,z0), (x0,y0,z0), (x0,y1,z0), (x1,y1,z0)], (0, 0, -1)),
        # Top (Y+)
        ([(x0,y1,z1), (x1,y1,z1), (x1,y1,z0), (x0,y1,z0)], (0, 1, 0)),
        # Bottom (Y-)
        ([(x0,y0,z0), (x1,y0,z0), (x1,y0,z1), (x0,y0,z1)], (0, -1, 0)),
        # Right (X+)
        ([(x1,y0,z1), (x1,y0,z0), (x1,y1,z0), (x1,y1,z1)], (1, 0, 0)),
        # Left (X-)
        ([(x0,y0,z0), (x0,y0,z1), (x0,y1,z1), (x0,y1,z0)], (-1, 0, 0)),
    ]

    positions = []
    normals = []
    colors = []
    indices = []

    v_offset = 0
    for quad, norm in faces:
        for p in quad:
            positions.append(p)
            normals.append(norm)
            colors.append((r, g, b, 1.0))
        
        # 2 triangles per quad
        indices.extend([v_offset + 0, v_offset + 1, v_offset + 2])
        indices.extend([v_offset + 0, v_offset + 2, v_offset + 3])
        v_offset += 4

    return positions, normals, colors, indices

def create_pyramid_mesh(base_min, base_max, tip_pt, color):
    x0, y0, z0 = base_min
    x1, y1, z1 = base_max
    tx, ty, tz = tip_pt
    r, g, b = color

    positions = []
    normals = []
    colors = []
    indices = []

    # 4 side triangles + 1 base quad
    triangles = [
        # Front
        ((x0,y0,z1), (x1,y0,z1), (tx,ty,tz)),
        # Right
        ((x1,y0,z1), (x1,y0,z0), (tx,ty,tz)),
        # Back
        ((x1,y0,z0), (x0,y0,z0), (tx,ty,tz)),
        # Left
        ((x0,y0,z0), (x0,y0,z1), (tx,ty,tz)),
    ]

    v_offset = 0
    for p0, p1, p2 in triangles:
        # compute normal
        ux, uy, uz = p1[0]-p0[0], p1[1]-p0[1], p1[2]-p0[2]
        vx, vy, vz = p2[0]-p0[0], p2[1]-p0[1], p2[2]-p0[2]
        nx = uy*vz - uz*vy
        ny = uz*vx - ux*vz
        nz = ux*vy - uy*vx
        length = math.sqrt(nx*nx + ny*ny + nz*nz) or 1.0
        norm = (nx/length, ny/length, nz/length)

        for p in (p0, p1, p2):
            positions.append(p)
            normals.append(norm)
            colors.append((r, g, b, 1.0))
        
        indices.extend([v_offset, v_offset+1, v_offset+2])
        v_offset += 3

    return positions, normals, colors, indices

def build_glb(all_positions, all_normals, all_colors, all_indices, model_name):
    # Pack binary data
    pos_bytes = bytearray()
    norm_bytes = bytearray()
    col_bytes = bytearray()
    idx_bytes = bytearray()

    min_pos = [float('inf')]*3
    max_pos = [float('-inf')]*3

    for p in all_positions:
        pos_bytes.extend(struct.pack('<fff', *p))
        for i in range(3):
            min_pos[i] = min(min_pos[i], p[i])
            max_pos[i] = max(max_pos[i], p[i])

    for n in all_normals:
        norm_bytes.extend(struct.pack('<fff', *n))

    for c in all_colors:
        col_bytes.extend(struct.pack('<ffff', *c))

    for idx in all_indices:
        idx_bytes.extend(struct.pack('<H', idx)) # uint16

    # Padding helper
    def pad4(b, pad_byte=b'\x00'):
        while len(b) % 4 != 0:
            b.extend(pad_byte)

    pad4(pos_bytes)
    pad4(norm_bytes)
    pad4(col_bytes)
    pad4(idx_bytes)

    # Offsets in BIN buffer
    offset0 = 0
    len0 = len(pos_bytes)

    offset1 = offset0 + len0
    len1 = len(norm_bytes)

    offset2 = offset1 + len1
    len2 = len(col_bytes)

    offset3 = offset2 + len2
    len3 = len(idx_bytes)

    bin_buffer = pos_bytes + norm_bytes + col_bytes + idx_bytes
    pad4(bin_buffer)

    num_vertices = len(all_positions)
    num_indices = len(all_indices)

    # Build glTF JSON metadata
    gltf_json = {
        "asset": {"version": "2.0", "generator": "AI Studio Class GLB Generator"},
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": model_name}],
        "meshes": [
            {
                "name": model_name,
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "COLOR_0": 2
                        },
                        "indices": 3,
                        "mode": 4 # TRIANGLES
                    }
                ]
            }
        ],
        "accessors": [
            {
                "bufferView": 0,
                "byteOffset": 0,
                "componentType": 5126, # FLOAT
                "count": num_vertices,
                "type": "VEC3",
                "min": min_pos,
                "max": max_pos
            },
            {
                "bufferView": 1,
                "byteOffset": 0,
                "componentType": 5126, # FLOAT
                "count": num_vertices,
                "type": "VEC3"
            },
            {
                "bufferView": 2,
                "byteOffset": 0,
                "componentType": 5126, # FLOAT
                "count": num_vertices,
                "type": "VEC4"
            },
            {
                "bufferView": 3,
                "byteOffset": 0,
                "componentType": 5123, # UNSIGNED_SHORT
                "count": num_indices,
                "type": "SCALAR"
            }
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offset0, "byteLength": len0, "target": 34962}, # ARRAY_BUFFER
            {"buffer": 0, "byteOffset": offset1, "byteLength": len1, "target": 34962},
            {"buffer": 0, "byteOffset": offset2, "byteLength": len2, "target": 34962},
            {"buffer": 0, "byteOffset": offset3, "byteLength": len3, "target": 34963}  # ELEMENT_ARRAY_BUFFER
        ],
        "buffers": [
            {"byteLength": len(bin_buffer)}
        ]
    }

    json_str = json.dumps(gltf_json, separators=(',', ':'))
    json_bytes = bytearray(json_str.encode('utf-8'))
    pad4(json_bytes, b' ') # JSON chunk padded with space

    # GLB Header + Chunks
    header_magic = 0x46546C67 # "glTF"
    header_version = 2
    json_chunk_type = 0x4E4F534A # "JSON"
    bin_chunk_type = 0x004E4942 # "BIN"

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buffer)

    glb_bytes = bytearray()
    # Header
    glb_bytes.extend(struct.pack('<III', header_magic, header_version, total_len))
    # JSON Chunk
    glb_bytes.extend(struct.pack('<II', len(json_bytes), json_chunk_type))
    glb_bytes.extend(json_bytes)
    # BIN Chunk
    glb_bytes.extend(struct.pack('<II', len(bin_buffer), bin_chunk_type))
    glb_bytes.extend(bin_buffer)

    return glb_bytes

def generate_class_mesh(class_role):
    all_pos, all_norm, all_col, all_idx = [], [], [], []

    def add_mesh(p, n, c, idx):
        v_offset = len(all_pos)
        all_pos.extend(p)
        all_norm.extend(n)
        all_col.extend(c)
        for i in idx:
            all_idx.append(v_offset + i)

    # Base Humanoid Anatomy Colors
    SKIN = (0.84, 0.65, 0.49)
    DARK_STEEL = (0.2, 0.22, 0.25)
    STEEL = (0.6, 0.65, 0.7)
    GOLD = (0.9, 0.72, 0.2)
    LEATHER = (0.45, 0.28, 0.16)
    DARK_LEATHER = (0.28, 0.18, 0.1)
    CLOTH_GREEN = (0.18, 0.45, 0.22)
    CLOTH_BLUE = (0.15, 0.25, 0.6)
    MAGIC_PURPLE = (0.45, 0.15, 0.6)
    GLOW_CYAN = (0.1, 0.85, 0.95)
    WOOD = (0.38, 0.22, 0.12)
    RED_ACCENT = (0.8, 0.15, 0.15)

    if class_role == "warrior":
      # WARRIOR MESH: Heavy Plate Armor, Great Visor Helmet, Broadsword & Tower Shield
      # Head/Helmet (Full Steel Visor Helmet + Gold Crest)
      p, n, c, i = create_box_mesh((-0.18, 1.45, -0.18), (0.18, 1.82, 0.18), STEEL)
      add_mesh(p, n, c, i)
      # Gold Helmet Crest
      p, n, c, i = create_box_mesh((-0.03, 1.82, -0.12), (0.03, 1.95, 0.12), GOLD)
      add_mesh(p, n, c, i)
      # Visor Slit
      p, n, c, i = create_box_mesh((-0.14, 1.60, 0.16), (0.14, 1.68, 0.19), DARK_STEEL)
      add_mesh(p, n, c, i)

      # Torso (Heavy Platebody with Gold Trim)
      p, n, c, i = create_box_mesh((-0.32, 0.75, -0.20), (0.32, 1.45, 0.20), STEEL)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.33, 1.10, -0.21), (0.33, 1.42, 0.21), GOLD)
      add_mesh(p, n, c, i)

      # Pauldrons (Shoulders)
      p, n, c, i = create_box_mesh((-0.48, 1.25, -0.22), (-0.30, 1.48, 0.22), STEEL)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.30, 1.25, -0.22), (0.48, 1.48, 0.22), STEEL)
      add_mesh(p, n, c, i)

      # Arms & Gauntlets
      p, n, c, i = create_box_mesh((-0.44, 0.75, -0.12), (-0.32, 1.25, 0.12), STEEL)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.32, 0.75, -0.12), (0.44, 1.25, 0.12), STEEL)
      add_mesh(p, n, c, i)

      # Legs (Platelegs)
      p, n, c, i = create_box_mesh((-0.30, 0.15, -0.18), (-0.02, 0.75, 0.18), STEEL)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.02, 0.15, -0.18), (0.30, 0.75, 0.18), STEEL)
      add_mesh(p, n, c, i)

      # Boots (Armored Sabatons)
      p, n, c, i = create_box_mesh((-0.30, 0.0, -0.25), (-0.02, 0.15, 0.18), DARK_STEEL)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.02, 0.0, -0.25), (0.30, 0.15, 0.18), DARK_STEEL)
      add_mesh(p, n, c, i)

      # Weapon: Broadsword (Right Hand: X > 0.4)
      p, n, c, i = create_box_mesh((0.42, 0.55, -0.05), (0.48, 0.75, 0.05), LEATHER) # Hilt
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.38, 0.75, -0.10), (0.52, 0.80, 0.10), GOLD) # Guard
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.43, 0.80, -0.04), (0.47, 2.10, 0.04), STEEL) # Blade
      add_mesh(p, n, c, i)

      # Shield: Kite Shield (Left Arm: X < -0.4)
      p, n, c, i = create_box_mesh((-0.55, 0.55, 0.10), (-0.42, 1.25, 0.45), STEEL)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.56, 0.53, 0.08), (-0.41, 1.27, 0.47), GOLD) # Rim
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.57, 0.80, 0.22), (-0.40, 1.00, 0.33), RED_ACCENT) # Emblem
      add_mesh(p, n, c, i)

    elif class_role == "mage":
      # MAGE MESH: Arcane Robes, Pointed Wizard Hat, Orb Archmage Staff
      # Head (Skin face)
      p, n, c, i = create_box_mesh((-0.15, 1.45, -0.15), (0.15, 1.75, 0.15), SKIN)
      add_mesh(p, n, c, i)

      # Pointed Wizard Hat (Brim + Cone Pyramid)
      p, n, c, i = create_box_mesh((-0.30, 1.72, -0.30), (0.30, 1.80, 0.30), MAGIC_PURPLE) # Brim
      add_mesh(p, n, c, i)
      p, n, c, i = create_pyramid_mesh((-0.22, 1.80, -0.22), (0.22, 1.80, 0.22), (0.0, 2.40, 0.0), MAGIC_PURPLE) # Cone
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.23, 1.79, -0.23), (0.23, 1.85, 0.23), GOLD) # Band
      add_mesh(p, n, c, i)

      # Torso (Long Wizard Robe Top)
      p, n, c, i = create_box_mesh((-0.28, 0.80, -0.18), (0.28, 1.45, 0.18), CLOTH_BLUE)
      add_mesh(p, n, c, i)
      # Gold Arcane Belt & Collar Trim
      p, n, c, i = create_box_mesh((-0.29, 0.80, -0.19), (0.29, 0.90, 0.19), GOLD)
      add_mesh(p, n, c, i)

      # Robe Skirt (Lower Body extending down)
      p, n, c, i = create_box_mesh((-0.32, 0.10, -0.22), (0.32, 0.80, 0.22), CLOTH_BLUE)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.33, 0.08, -0.23), (0.33, 0.16, 0.23), GOLD) # Skirt Hem
      add_mesh(p, n, c, i)

      # Sleeves & Hands
      p, n, c, i = create_box_mesh((-0.42, 0.75, -0.14), (-0.28, 1.28, 0.14), MAGIC_PURPLE)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.28, 0.75, -0.14), (0.42, 1.28, 0.14), MAGIC_PURPLE)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.40, 0.60, -0.08), (-0.30, 0.75, 0.08), SKIN)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.30, 0.60, -0.08), (0.40, 0.75, 0.08), SKIN)
      add_mesh(p, n, c, i)

      # Weapon: Archmage Staff (Right Hand: X > 0.35)
      p, n, c, i = create_box_mesh((0.35, 0.0, 0.0), (0.41, 2.20, 0.06), WOOD) # Shaft
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.32, 2.10, -0.04), (0.44, 2.25, 0.10), GOLD) # Head mount
      add_mesh(p, n, c, i)
      # Glowing Crystal Orb on top
      p, n, c, i = create_box_mesh((0.30, 2.25, -0.06), (0.46, 2.42, 0.12), GLOW_CYAN)
      add_mesh(p, n, c, i)

      # Floating Mystical Cape (Back)
      p, n, c, i = create_box_mesh((-0.28, 0.20, -0.24), (0.28, 1.40, -0.19), MAGIC_PURPLE)
      add_mesh(p, n, c, i)

    elif class_role == "ranger":
      # RANGER MESH: Leather Agility Armor, Hood/Cowl, Longbow & Quiver
      # Head / Archer Cowl Hood
      p, n, c, i = create_box_mesh((-0.16, 1.45, -0.16), (0.16, 1.76, 0.16), SKIN) # Face
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.20, 1.55, -0.20), (0.20, 1.82, 0.20), CLOTH_GREEN) # Hood Top
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.12, 1.78, 0.0), (0.18, 1.95, 0.04), RED_ACCENT) # Feather
      add_mesh(p, n, c, i)

      # Torso (Leather Tunic + Shoulder Harness)
      p, n, c, i = create_box_mesh((-0.28, 0.78, -0.18), (0.28, 1.45, 0.18), LEATHER)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.29, 0.85, -0.19), (0.29, 1.05, 0.19), DARK_LEATHER) # Belt & Pouch
      add_mesh(p, n, c, i)

      # Shoulders & Arms
      p, n, c, i = create_box_mesh((-0.40, 0.75, -0.12), (-0.28, 1.25, 0.12), CLOTH_GREEN)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.28, 0.75, -0.12), (0.40, 1.25, 0.12), CLOTH_GREEN)
      add_mesh(p, n, c, i)
      # Archer Bracers
      p, n, c, i = create_box_mesh((-0.39, 0.65, -0.10), (-0.29, 0.85, 0.10), DARK_LEATHER)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.29, 0.65, -0.10), (0.39, 0.85, 0.10), DARK_LEATHER)
      add_mesh(p, n, c, i)

      # Legs & Boots
      p, n, c, i = create_box_mesh((-0.26, 0.20, -0.15), (-0.03, 0.78, 0.15), DARK_LEATHER)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.03, 0.20, -0.15), (0.26, 0.78, 0.15), DARK_LEATHER)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.26, 0.0, -0.22), (-0.03, 0.22, 0.15), LEATHER) # Boots
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((0.03, 0.0, -0.22), (0.26, 0.22, 0.15), LEATHER)
      add_mesh(p, n, c, i)

      # Weapon: Longbow (Left Hand: X < -0.35)
      p, n, c, i = create_box_mesh((-0.45, 0.10, 0.10), (-0.38, 2.0, 0.16), WOOD) # Curved Limb
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.44, 0.90, 0.08), (-0.39, 1.15, 0.18), DARK_LEATHER) # Grip
      add_mesh(p, n, c, i)

      # Back Quiver & Arrow Shafts
      p, n, c, i = create_box_mesh((-0.12, 0.70, -0.28), (0.12, 1.45, -0.20), LEATHER)
      add_mesh(p, n, c, i)
      p, n, c, i = create_box_mesh((-0.10, 1.45, -0.26), (0.10, 1.65, -0.22), GOLD) # Arrow fletchings
      add_mesh(p, n, c, i)

    glb_bytes = build_glb(all_pos, all_norm, all_col, all_idx, f"{class_role}_mesh")
    return glb_bytes

def main():
    target_dir = "app/src/main/assets/models"
    os.makedirs(target_dir, exist_ok=True)

    roles = ["warrior", "mage", "ranger"]
    for role in roles:
        glb_data = generate_class_mesh(role)
        file_path = os.path.join(target_dir, f"{role}.glb")
        with open(file_path, "wb") as f:
            f.write(glb_data)
        print(f"Generated {file_path}: {len(glb_data)} bytes")

if __name__ == "__main__":
    main()
