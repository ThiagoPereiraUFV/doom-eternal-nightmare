/**
 * Procedural PBR texture sets (base colour, normal, roughness), generated in
 * memory so the game needs no image files. Colour maps are mostly neutral so
 * each material can tint them with its own colour.
 */

import * as THREE from "three";
import { fbm, worley, tileNoise, hash } from "./noise.js";

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Surface recipes: (u, v) -> [height 0..1, shade (number or rgb) 0..1,
 * roughness 0..1]. Every recipe tiles seamlessly.
 */
const RECIPES = {
  // Machined and blued/anodised steel: fine directional scratches.
  metal(u, v) {
    const n = fbm(u, v, 8, 4, 3);
    const scratch = tileNoise(u * 4, v * 160, 4, 160, 11);
    const wear = clamp01((fbm(u, v, 5, 4, 29) - 0.62) * 3);
    return [
      n * 0.25 + scratch * 0.1,
      0.82 + n * 0.14 + wear * 0.18,
      0.75 + n * 0.25 - wear * 0.3 + (scratch - 0.5) * 0.12,
    ];
  },
  // Injection-moulded polymer and rubber: tight stipple.
  stipple(u, v) {
    const [d] = worley(u, v, 40, 5);
    const n = fbm(u, v, 6, 3, 8);
    return [1 - d, 0.9 + n * 0.1, 0.85 + (d - 0.5) * 0.2];
  },
  // Oiled hardwood with grain running along u.
  wood(u, v) {
    const warp = fbm(u, v, 2, 2, 17);
    const ring = Math.abs(Math.sin((v * 7 + warp * 1.4) * Math.PI));
    const pore = tileNoise(u * 24, v * 190, 24, 190, 4);
    const tone = 0.62 + 0.2 * ring + 0.24 * (pore - 0.5);
    return [
      ring * 0.2 + pore * 0.25,
      [tone, tone * 0.94, tone * 0.86],
      0.6 + (1 - pore) * 0.3,
    ];
  },
  // Woven ripstop fabric.
  fabric(u, v) {
    const s = 64;
    const a = Math.sin(u * s * Math.PI * 2);
    const b = Math.sin(v * s * Math.PI * 2);
    const weave = (a > 0 !== b > 0 ? Math.abs(a) : Math.abs(b)) * 0.8;
    const rip = (u * 8) % 1 < 0.04 || (v * 8) % 1 < 0.04 ? 0.25 : 0;
    const n = fbm(u, v, 5, 4, 41);
    return [weave * 0.6 + rip, 0.72 + weave * 0.12 + n * 0.22, 1];
  },
  // Cordura / canvas gear: coarser weave.
  canvas(u, v) {
    const w =
      Math.abs(Math.sin(u * 30 * Math.PI)) *
      Math.abs(Math.sin(v * 30 * Math.PI));
    const n = fbm(u, v, 6, 4, 43);
    return [w, 0.72 + w * 0.15 + n * 0.2, 0.95];
  },
  // Living or dead skin: pores, creases, blotches.
  skin(u, v) {
    const [d1, d2] = worley(u, v, 26, 9);
    const crease = clamp01((d2 - d1) * 3);
    const n = fbm(u, v, 5, 5, 23);
    return [
      crease * 0.5 + n * 0.5,
      0.72 + n * 0.28 + crease * 0.08,
      0.55 + n * 0.4,
    ];
  },
  // Thick cracked hide: deep fissures between plates.
  hide(u, v) {
    const [d1, d2] = worley(u + fbm(u, v, 4, 3, 2) * 0.08, v, 11, 31);
    const plate = clamp01((d2 - d1) * 2.4);
    const n = fbm(u, v, 8, 4, 33);
    return [
      plate * 0.75 + n * 0.25,
      0.62 + plate * 0.26 + n * 0.18,
      0.7 + n * 0.3,
    ];
  },
  // Horn, bone and keratin: longitudinal ridges.
  bone(u, v) {
    const ridge = tileNoise(u * 40, v * 5, 40, 5, 51);
    const n = fbm(u, v, 6, 4, 53);
    return [
      ridge * 0.6 + n * 0.4,
      [0.72 + n * 0.28, 0.7 + n * 0.27, 0.66 + n * 0.25],
      0.5 + ridge * 0.3,
    ];
  },
  // Painted military steel: orange peel, chips and dust.
  paint(u, v) {
    const peel = fbm(u, v, 48, 2, 61);
    const dust = fbm(u, v, 4, 5, 63);
    const chip = clamp01((fbm(u, v, 14, 3, 65) - 0.78) * 9);
    const shade = 0.8 + dust * 0.22 - chip * 0.3;
    return [peel * 0.2 - chip * 0.2 + 0.3, shade, 0.7 + dust * 0.3];
  },
  concrete(u, v) {
    const n = fbm(u, v, 5, 6, 71);
    const [d] = worley(u, v, 22, 73);
    const pit = d < 0.18 ? (0.18 - d) * 4 : 0;
    const stain = clamp01((fbm(u, v * 0.5, 4, 4, 75) - 0.5) * 2.5);
    const form = Math.min(v % 0.5, 0.5 - (v % 0.5)) < 0.006 ? 0.35 : 0;
    const shade = 0.68 + n * 0.36 - pit * 0.3 - stain * 0.22 - form * 0.5;
    return [n * 0.5 + 0.4 - pit - form, shade, 0.9];
  },
  brick(u, v) {
    const rows = 16;
    const cols = 6;
    const row = Math.floor(v * rows);
    const x = u * cols + (row % 2) * 0.5;
    const col = Math.floor(x) % cols;
    const fx = x % 1;
    const fy = (v * rows) % 1;
    const rough = (fbm(u, v, 24, 3, 81) - 0.5) * 0.09;
    const edge = Math.min(fx, 1 - fx) * (2.6 / 1) + rough;
    const edgeY = Math.min(fy, 1 - fy) + rough;
    const face = clamp01((Math.min(edge, edgeY) - 0.07) * 9);
    const n = fbm(u, v, 12, 4, 83);
    const tint = 0.7 + hash(col, row, 85) * 0.5;
    const soot = clamp01((fbm(u, v, 3, 4, 87) - 0.5) * 2) * 0.35;
    const b = (0.55 + n * 0.45) * tint - soot;
    const m = 0.55 + n * 0.3 - soot;
    const rgb = [
      m + (b * 0.85 - m) * face,
      m + (b * 0.45 - m) * face,
      m * 0.95 + (b * 0.3 - m * 0.95) * face,
    ];
    return [face * 0.75 + n * 0.25, rgb, 0.92];
  },
  stone(u, v) {
    const wu = u + (fbm(u, v, 6, 3, 91) - 0.5) * 0.07;
    const wv = v + (fbm(u, v, 6, 3, 92) - 0.5) * 0.07;
    const [d1, d2] = worley((wu + 1) % 1, (wv + 1) % 1, 5, 93);
    const face = clamp01((d2 - d1 - 0.04) * 7);
    const n = fbm(u, v, 9, 5, 95);
    const dome = clamp01((d2 - d1) * 1.4);
    return [
      face * 0.4 + dome * 0.35 + n * 0.35,
      0.3 + face * (0.35 + n * 0.4),
      0.9,
    ];
  },
  // Riveted, rusting bulkhead plate.
  plate(u, v) {
    const s = 2;
    const fx = (u * s) % 1;
    const fy = (v * s) % 1;
    const ex = Math.min(fx, 1 - fx);
    const ey = Math.min(fy, 1 - fy);
    const seam = Math.min(ex, ey) < 0.012 ? 1 : 0;
    const rx = Math.abs(((fx * 4) % 1) - 0.5) / 4;
    const ry = Math.abs(((fy * 4) % 1) - 0.5) / 4;
    let rivet = 0;
    if (ex < 0.11 && ex > 0.035) {
      rivet = clamp01(1 - Math.hypot(ex - 0.07, ry) / 0.028);
    }
    if (ey < 0.11 && ey > 0.035) {
      rivet = Math.max(rivet, clamp01(1 - Math.hypot(ey - 0.07, rx) / 0.028));
    }
    const rust = clamp01((fbm(u, v, 5, 6, 97) - 0.52) * 4);
    const streak = clamp01((tileNoise(u * 50, v * 3, 50, 3, 98) - 0.6) * 2);
    const base = 0.75 + fbm(u, v, 16, 3, 99) * 0.2 - seam * 0.4;
    const r = clamp01(rust + streak * 0.35);
    return [
      0.5 - seam * 0.4 + rivet * 0.45 + rust * 0.08,
      [
        base + (0.62 - base) * r,
        base + (0.36 - base) * r,
        base + (0.22 - base) * r,
      ],
      0.45 + r * 0.5,
    ];
  },
  // Worn flagstone floor.
  flags(u, v) {
    const s = 4;
    const row = Math.floor(v * s);
    const x = u * s + hash(row, 3, 7);
    const col = Math.floor(x) % s;
    const fx = x % 1;
    const fy = (v * s) % 1;
    const jit = (fbm(u, v, 20, 3, 103) - 0.5) * 0.07;
    const face = clamp01((Math.min(fx, 1 - fx, fy, 1 - fy) + jit - 0.02) * 18);
    const n = fbm(u, v, 8, 6, 105);
    const tint = 0.75 + hash(col, row, 107) * 0.3;
    return [
      face * 0.6 + n * 0.4,
      (0.35 + face * 0.65) * (0.6 + n * 0.55) * tint,
      0.6 + n * 0.4,
    ];
  },
};

const cache = new Map();

function dataTexture(data, size, srgb) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * @param {keyof typeof RECIPES} name
 * @param {number} [size] - texels per side
 * @returns {{ map: THREE.Texture, normalMap: THREE.Texture, roughnessMap: THREE.Texture }}
 */
export function surface(name, size = 256) {
  const key = `${name}:${size}`;
  let set = cache.get(key);
  if (set) {
    return set;
  }

  const height = new Float32Array(size * size);
  const color = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const recipe = RECIPES[name];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const [h, c, r] = recipe(x / size, y / size);
      height[i] = h;
      const rgb = typeof c === "number" ? [c, c, c] : c;
      for (let k = 0; k < 3; k++) {
        color[i * 4 + k] = clamp01(rgb[k]) * 255;
        rough[i * 4 + k] = clamp01(r) * 255;
      }
      color[i * 4 + 3] = rough[i * 4 + 3] = 255;
    }
  }

  const strength = size / 110;
  for (let y = 0; y < size; y++) {
    const up = ((y + 1) % size) * size;
    const down = ((y - 1 + size) % size) * size;
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const dx =
        (height[y * size + ((x + 1) % size)] -
          height[y * size + ((x - 1 + size) % size)]) *
        strength;
      const dy = (height[up + x] - height[down + x]) * strength;
      const len = Math.hypot(dx, dy, 1);
      normal[i * 4] = (-dx / len) * 127.5 + 127.5;
      normal[i * 4 + 1] = (-dy / len) * 127.5 + 127.5;
      normal[i * 4 + 2] = (1 / len) * 127.5 + 127.5;
      normal[i * 4 + 3] = 255;
    }
  }

  set = {
    map: dataTexture(color, size, true),
    normalMap: dataTexture(normal, size, false),
    roughnessMap: dataTexture(rough, size, false),
  };
  cache.set(key, set);
  return set;
}

/**
 * Textured PBR material.
 * @param {string} recipe - surface recipe name
 * @param {number} color - tint
 * @param {object} [extra] - MeshStandardMaterial parameters; `bump` scales
 *   the normal map.
 */
export function pbr(recipe, color, { bump = 1, size, ...extra } = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    metalness: 0,
    ...surface(recipe, size),
    ...extra,
  });
  material.normalScale.set(bump, bump);
  return material;
}
