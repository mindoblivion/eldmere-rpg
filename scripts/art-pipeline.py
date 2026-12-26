#!/usr/bin/env python3
"""Eldmere one-command art pipeline (stdlib; Pillow used when available).

Usage:
    python3 scripts/art-pipeline.py            # dry-run report (default)
    python3 scripts/art-pipeline.py --check    # report + exit 1 if invalid/over budget
    python3 scripts/art-pipeline.py --write    # manifest + LICENSES section + recompressed copies

What it does:
  * Inventories web/src/assets/** (the shipped game art).
  * Validates every .webp/.png/.jpg/.jpeg by magic bytes and, when Pillow
    is installed, by decoding the header (format + dimensions).
  * Reports total size against the 1.5 MiB budget enforced by
    web/tests/release.ts ("game art is under 1.5 MB").
  * --write also:
      - writes art/atlas-manifest.json (path, bytes, format, size, sha256)
      - refreshes the marked inventory section in LICENSES.md
        (between <!-- art-pipeline:start --> and <!-- art-pipeline:end -->)
      - writes recompressed copies under art/optimized/ (Pillow only,
        only when smaller; originals are never overwritten — review the
        copies, then replace by hand if they look right).

Dry-run is the default and writes nothing. Exit codes: 0 ok,
1 = --check failed (invalid file or over budget), 2 = usage/io error.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

BUDGET_BYTES = int(1.5 * 1024 * 1024)  # matches web/tests/release.ts
IMAGE_EXTS = {".webp", ".png", ".jpg", ".jpeg"}
ROOT = Path(__file__).resolve().parent.parent
ASSET_DIR = ROOT / "web" / "src" / "assets"
MANIFEST = ROOT / "art" / "atlas-manifest.json"
OPTIMIZED_DIR = ROOT / "art" / "optimized"
LICENSES = ROOT / "LICENSES.md"
MARK_START = "<!-- art-pipeline:start -->"
MARK_END = "<!-- art-pipeline:end -->"

try:
    from PIL import Image  # type: ignore
except ImportError:  # pragma: no cover - depends on environment
    Image = None


def find_tool(name: str, *fallbacks: str) -> str | None:
    """Adopted free tools: PATH first, then Walter's durable tool dir."""
    found = shutil.which(name)
    if found:
        return found
    for fb in fallbacks:
        cand = Path(fb).expanduser()
        if cand.is_file():
            return str(cand)
    return None


# oxipng (MIT) / cwebp (BSD-3, libwebp) are build tools only — nothing
# of theirs ships in the game. gltf-transform+meshopt is reported for
# completeness: Eldmere ships no GLBs (2D canvas, pre-rendered WebP
# props), so it has no input here and stays smoke-only for this repo.
OXIPNG = find_tool("oxipng", "~/workspace/tools/oxipng/oxipng")
CWEBP = find_tool("cwebp")
GLTF_TRANSFORM = find_tool("gltf-transform", "~/workspace/tools/gltf-transform/node_modules/.bin/gltf-transform")
# Adopted Dec 26 2026 (Walter): sharp/free-tex-packer/gltf-validator live in
# ~/workspace/tools/art-tools, driven by scripts/art-tools.mjs (build-time only).
ART_TOOLS = Path("~/workspace/tools/art-tools/node_modules").expanduser()
SHARP = (ART_TOOLS / "sharp").is_dir()
TEX_PACKER = (ART_TOOLS / "free-tex-packer-core").is_dir()
GLTF_VALIDATOR = (ART_TOOLS / "gltf-validator").is_dir()


def sniff_format(data: bytes) -> str | None:
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:3] == b"\xff\xd8\xff":
        return "jpeg"
    return None


def inventory() -> list[dict]:
    entries: list[dict] = []
    if not ASSET_DIR.is_dir():
        print(f"warning: {ASSET_DIR.relative_to(ROOT)} not found "
              "(partial checkout?) — inventory is empty", file=sys.stderr)
        return entries
    for path in sorted(p for p in ASSET_DIR.rglob("*") if p.is_file()):
        data = path.read_bytes()
        rel = path.relative_to(ROOT).as_posix()
        entry: dict = {
            "path": rel,
            "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
            "format": None,
            "width": None,
            "height": None,
            "valid": True,
            "problems": [],
        }
        if path.suffix.lower() in IMAGE_EXTS:
            fmt = sniff_format(data)
            entry["format"] = fmt
            expected = "jpeg" if path.suffix.lower() in (".jpg", ".jpeg") else path.suffix.lower()[1:]
            if fmt is None:
                entry["valid"] = False
                entry["problems"].append("unrecognized image header")
            elif fmt != expected:
                entry["valid"] = False
                entry["problems"].append(f"extension says {expected}, header says {fmt}")
            if Image is not None and fmt is not None:
                try:
                    with Image.open(path) as img:
                        img.verify()
                    with Image.open(path) as img:
                        entry["width"], entry["height"] = img.size
                except Exception as exc:  # corrupt/truncated file
                    entry["valid"] = False
                    entry["problems"].append(f"Pillow cannot decode: {exc}")
        entries.append(entry)
    return entries


def report(entries: list[dict]) -> tuple[int, int]:
    total = sum(e["bytes"] for e in entries)
    invalid = [e for e in entries if not e["valid"]]
    by_ext: dict[str, list[int]] = {}
    for e in entries:
        ext = Path(e["path"]).suffix.lower() or "(none)"
        by_ext.setdefault(ext, [0, 0])
        by_ext[ext][0] += 1
        by_ext[ext][1] += e["bytes"]
    print(f"assets: {len(entries)} files, {total} B ({total / 1024:.1f} KiB) "
          f"under {ASSET_DIR.relative_to(ROOT)}")
    for ext in sorted(by_ext):
        count, size = by_ext[ext]
        print(f"  {ext:8s} {count:4d} files  {size:9d} B")
    pct = 100.0 * total / BUDGET_BYTES
    headroom = BUDGET_BYTES - total
    state = "OVER BUDGET" if total >= BUDGET_BYTES else "within budget"
    print(f"budget: {BUDGET_BYTES} B (1.5 MiB, release test) — {pct:.1f}% used, "
          f"{headroom} B headroom — {state}")
    print(f"validation: {'Pillow decode + header' if Image else 'header only (Pillow not installed)'}; "
          f"{len(invalid)} invalid")
    print(f"tools: oxipng={'yes' if OXIPNG else 'absent'} cwebp={'yes' if CWEBP else 'absent (Pillow WebP fallback)'} "
          f"gltf-transform={'present, no GLB input in this repo' if GLTF_TRANSFORM else 'absent'} "
          f"sharp={'yes' if SHARP else 'absent'} free-tex-packer={'yes' if TEX_PACKER else 'absent'} "
          f"gltf-validator={'yes (gate: node scripts/art-tools.mjs gltf <file.glb>)' if GLTF_VALIDATOR else 'absent'}")
    for e in invalid:
        print(f"  INVALID {e['path']}: {'; '.join(e['problems'])}")
    largest = sorted(entries, key=lambda e: -e["bytes"])[:5]
    if largest:
        print("largest:")
        for e in largest:
            dims = f" {e['width']}x{e['height']}" if e["width"] else ""
            print(f"  {e['bytes']:9d} B{dims}  {e['path']}")
    return total, len(invalid)


def write_manifest(entries: list[dict], total: int) -> None:
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generatedBy": "scripts/art-pipeline.py --write",
        "assetRoot": "web/src/assets",
        "budgetBytes": BUDGET_BYTES,
        "totalBytes": total,
        "fileCount": len(entries),
        "files": entries,
    }
    MANIFEST.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {MANIFEST.relative_to(ROOT)} ({len(entries)} files)")


def write_licenses_section(entries: list[dict], total: int) -> None:
    lines = [
        MARK_START,
        "## Art inventory (generated — do not hand-edit)",
        "",
        f"`web/src/assets`: {len(entries)} files, {total} B "
        f"({total / 1024:.1f} KiB) of the {BUDGET_BYTES} B (1.5 MiB) budget. "
        "Regenerate with `python3 scripts/art-pipeline.py --write` "
        "(see ART-BUDGET.md). License for each asset is in the tables above; "
        "this section is inventory only.",
        "",
        "| File | Bytes | Format | Dimensions |",
        "|---|---:|---|---|",
    ]
    for e in entries:
        dims = f"{e['width']}x{e['height']}" if e["width"] else "—"
        lines.append(f"| {e['path']} | {e['bytes']} | {e['format'] or '—'} | {dims} |")
    lines.append(MARK_END)
    section = "\n".join(lines) + "\n"
    if LICENSES.is_file():
        text = LICENSES.read_text(encoding="utf-8")
        if MARK_START in text and MARK_END in text:
            before, rest = text.split(MARK_START, 1)
            _, after = rest.split(MARK_END, 1)
            LICENSES.write_text(before + section.rstrip("\n") + after, encoding="utf-8")
        else:
            LICENSES.write_text(text.rstrip("\n") + "\n\n" + section, encoding="utf-8")
    else:
        LICENSES.write_text("# License ledger\n\n" + section, encoding="utf-8")
    print(f"updated {LICENSES.relative_to(ROOT)} inventory section")


def write_optimized(entries: list[dict]) -> None:
    if Image is None and not (OXIPNG or CWEBP):
        print("recompress: skipped (Pillow, oxipng and cwebp all absent)")
        return
    saved = kept = 0
    for e in entries:
        if not e["valid"] or e["format"] not in ("webp", "png", "jpeg"):
            continue
        src = ROOT / e["path"]
        dst = OPTIMIZED_DIR / Path(e["path"]).relative_to("web/src/assets")
        dst.parent.mkdir(parents=True, exist_ok=True)
        try:
            if e["format"] == "png" and OXIPNG:
                shutil.copyfile(src, dst)
                subprocess.run([OXIPNG, "-o", "4", "--strip", "safe", "-q", str(dst)],
                               check=True, capture_output=True, timeout=120)
            elif e["format"] == "webp" and CWEBP:
                subprocess.run([CWEBP, "-quiet", "-q", "82", str(src), "-o", str(dst)],
                               check=True, capture_output=True, timeout=120)
            else:
                with Image.open(src) as img:
                    img.load()
                    if e["format"] == "webp":
                        img.save(dst, "WEBP", quality=82, method=6)
                    elif e["format"] == "png":
                        img.save(dst, "PNG", optimize=True)
                    else:
                        img.convert("RGB").save(dst, "JPEG", quality=82, optimize=True, progressive=True)
        except Exception as exc:
            print(f"  recompress failed {e['path']}: {exc}")
            continue
        new_size = dst.stat().st_size
        if new_size < e["bytes"]:
            saved += e["bytes"] - new_size
            kept += 1
            print(f"  {e['path']}: {e['bytes']} -> {new_size} B (copy in art/optimized/)")
        else:
            dst.unlink()
    print(f"recompress: {kept} smaller copies in art/optimized/, {saved} B potential saving "
          "(originals untouched — review, then replace by hand)")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true",
                      help="report only; exit 1 if any file is invalid or over budget")
    mode.add_argument("--write", action="store_true",
                      help="write manifest, LICENSES inventory, recompressed copies")
    args = ap.parse_args(argv)

    entries = inventory()
    total, invalid = report(entries)
    if args.write:
        write_manifest(entries, total)
        write_licenses_section(entries, total)
        write_optimized(entries)
    else:
        print("dry-run: nothing written (use --write to emit manifest/LICENSES/copies)")
    if args.check and (invalid or total >= BUDGET_BYTES):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
