#!/usr/bin/env node
/**
 * optimize-models.js
 * Builds web-ready GLBs from the raw sources in assets/models-src/ into
 * assets/models/ (same relative paths), which is what the game loads.
 * Quality is preserved: geometry is quantized and meshopt-compressed (visually
 * identical in side-by-side renders), textures pass through untouched.
 *
 * Run: yarn build:models   (skips models whose output is newer than the source)
 *      yarn build:models --force
 *
 * Output meshes use EXT_meshopt_compression; the runtime decoder is wired in
 * src/utils/loadGLTF.js — keep the two in sync.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "assets", "models-src");
const OUT_DIR = path.join(ROOT, "assets", "models");

// Mesh simplification is deliberately absent: even at a 0.01% error bound it
// left visible shading streaks on these generated meshes (their normals carry
// baked surface detail) while saving only 2–12% of the file size.

// Quantization bits. Texcoords get 14 (default 12) because the source
// textures are 4096 px and 12 bits would shift UVs by up to a texel.
const QUANTIZE = {
  quantizePosition: 16,
  quantizeNormal: 10,
  quantizeTexcoord: 14,
};

// Textures are deliberately left alone: sources already ship WebP, and
// re-encoding or downscaling them was the visible quality loss.

function findGlbs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return findGlbs(full);
    }
    return entry.name.toLowerCase().endsWith(".glb") ? [full] : [];
  });
}

function countTriangles(document) {
  let count = 0;
  for (const mesh of document.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      count += (indices ?? prim.getAttribute("POSITION")).getCount() / 3;
    }
  }
  return count;
}

function isUpToDate(src, out) {
  return (
    fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs
  );
}

const formatMB = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

async function optimize(io, src, out) {
  const document = await io.read(src);
  const trianglesBefore = countTriangles(document);

  await document.transform(
    dedup(),
    weld(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: "medium", ...QUANTIZE }),
  );

  const trianglesAfter = countTriangles(document);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await io.write(out, document);

  console.log(
    `✓ ${path.relative(ROOT, out)}  ` +
      `${formatMB(fs.statSync(src).size)} → ${formatMB(fs.statSync(out).size)}, ` +
      `${Math.round(trianglesBefore).toLocaleString()} → ` +
      `${Math.round(trianglesAfter).toLocaleString()} triangles`,
  );
}

async function main() {
  const force = process.argv.includes("--force");
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      "meshopt.encoder": MeshoptEncoder,
      "meshopt.decoder": MeshoptDecoder,
    });

  const sources = fs.existsSync(SRC_DIR) ? findGlbs(SRC_DIR) : [];
  if (!sources.length) {
    console.log(`No .glb sources in ${path.relative(ROOT, SRC_DIR)}/`);
    return;
  }

  for (const src of sources) {
    const out = path.join(OUT_DIR, path.relative(SRC_DIR, src));
    if (!force && isUpToDate(src, out)) {
      console.log(`· ${path.relative(ROOT, out)} up to date`);
      continue;
    }
    await optimize(io, src, out);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
