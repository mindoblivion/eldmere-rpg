// Eldmere art tools (build-time only, nothing ships): sharp (Apache-2.0),
// free-tex-packer-core (MIT), gltf-validator (Apache-2.0).
// Tools live outside the repo: $ART_TOOLS_DIR or ~/workspace/tools/art-tools.
// Usage: node scripts/art-tools.mjs sharp|atlas|gltf [files...]
import fs from "fs";
import path from "path";
import os from "os";
import { createRequire } from "module";

const toolsDir = process.env.ART_TOOLS_DIR || path.join(os.homedir(), "workspace/tools/art-tools");
const requireFromTools = createRequire(path.join(toolsDir, "package.json"));
const mode = process.argv[2];

async function sharpMode() {
  const sharp = requireFromTools("sharp");
  const dir = "web/src/assets/props";
  let before = 0, after = 0, better = 0, n = 0;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".webp"))) {
    const p = path.join(dir, f), buf = fs.readFileSync(p);
    before += buf.length; n++;
    const out = await sharp(buf).webp({ quality: 82, effort: 6 }).toBuffer();
    if (out.length < buf.length) { after += out.length; better++; fs.mkdirSync("art/optimized/props", { recursive: true }); fs.writeFileSync(path.join("art/optimized/props", f), out); }
    else after += buf.length;
  }
  console.log(`sharp: ${n} props ${before} -> ${after} B (potential saving ${before - after} B, ${better} smaller; copies in art/optimized/props, originals untouched)`);
}

async function atlasMode() {
  const packer = requireFromTools("free-tex-packer-core");
  const dir = "web/src/assets/props";
  const images = fs.readdirSync(dir).filter(f => f.endsWith(".webp")).slice(0, 40)
    .map(f => ({ path: f, contents: fs.readFileSync(path.join(dir, f)) }));
  const files = await new Promise((resolve, reject) =>
    packer(images, { textureName: "props-atlas", width: 2048, height: 2048, fixedSize: false, padding: 2, allowRotation: false, detectIdentical: true, allowTrim: true, exporter: "JsonHash", removeFileExtension: true, prependFolderName: false },
      (files, error) => error ? reject(error) : resolve(files)));
  fs.mkdirSync("art/atlas", { recursive: true });
  let total = 0;
  for (const f of files) { fs.writeFileSync(path.join("art/atlas", f.name), f.buffer); total += f.buffer.length; console.log(`atlas: art/atlas/${f.name} ${f.buffer.length} B`); }
  console.log(`atlas total ${total} B for ${images.length} props (trial only — no runtime loader until tested on device)`);
}

async function gltfMode() {
  const validator = requireFromTools("gltf-validator");
  const files = process.argv.slice(3);
  const targets = files.length ? files : [];
  if (!targets.length) { console.log("gltf-validator: no GLB/GLTF inputs (Eldmere ships pre-rendered WebP) — gate ready for Blender exports"); return; }
  let bad = 0;
  for (const f of targets) {
    const report = await validator.validateBytes(new Uint8Array(fs.readFileSync(f)), { uri: f });
    const errors = report.issues?.numErrors ?? 0;
    console.log(`gltf-validator: ${f} errors=${errors} warnings=${report.issues?.numWarnings ?? 0}`);
    if (errors) bad++;
  }
  if (bad) process.exit(1);
}

if (mode === "sharp") await sharpMode();
else if (mode === "atlas") await atlasMode();
else if (mode === "gltf") await gltfMode();
else { console.error("usage: node scripts/art-tools.mjs sharp|atlas|gltf [files...]"); process.exit(2); }
