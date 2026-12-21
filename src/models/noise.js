/** Deterministic value noise shared by the procedural textures and meshes. */

export function hash(x, y, z = 0) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

/** 2D value noise in [0,1] that tiles every `px` x `py` lattice cells. */
export function tileNoise(x, y, px, py = px, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const x0 = ((ix % px) + px) % px;
  const y0 = ((iy % py) + py) % py;
  const x1 = (x0 + 1) % px;
  const y1 = (y0 + 1) % py;
  return mix(
    mix(hash(x0, y0, seed), hash(x1, y0, seed), fx),
    mix(hash(x0, y1, seed), hash(x1, y1, seed), fx),
    fy,
  );
}

/** Tileable fractal noise over the unit square, roughly in [0,1]. */
export function fbm(u, v, cells, octaves = 4, seed = 0) {
  let sum = 0;
  let norm = 0;
  let amp = 1;
  for (let i = 0; i < octaves; i++) {
    const c = cells << i;
    sum += amp * tileNoise(u * c, v * c, c, c, seed + i);
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Tileable Worley noise: distances to the two nearest feature points. */
export function worley(u, v, cells, seed = 0) {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let d1 = 9;
  let d2 = 9;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ((ix + dx + cells) % cells) | 0;
      const cy = ((iy + dy + cells) % cells) | 0;
      const px = ix + dx + hash(cx, cy, seed);
      const py = iy + dy + hash(cx, cy, seed + 1);
      const d = Math.hypot(px - x, py - y);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return [d1, d2];
}

/** 3D value noise in [-1,1]. */
export function noise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);
  const layer = (k) =>
    mix(
      mix(hash(ix, iy, k), hash(ix + 1, iy, k), fx),
      mix(hash(ix, iy + 1, k), hash(ix + 1, iy + 1, k), fx),
      fy,
    );
  return mix(layer(iz), layer(iz + 1), fz) * 2 - 1;
}
