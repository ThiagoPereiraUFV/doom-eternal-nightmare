/**
 * Organic modelling: smooth-blended signed-distance primitives meshed with
 * surface nets, plus tapered sweeps for horns, claws and teeth.
 *
 * Primitives: seg(a, b, ra, rb) is a tapered capsule; ball(c, r) an
 * ellipsoid. Either may carry a colour, or `carve: true` to cut a hollow.
 */

import * as THREE from "three";
import { boxUVs } from "./Kit.js";
import { noise3 } from "./noise.js";

/** Mesh coarseness: trades triangles for silhouette smoothness. */
const DETAIL = 1.9;
let coarseness = 1;

/** Run `build` with every sculpt `factor` times coarser (for distant LODs). */
export function atDetail(factor, build) {
  const previous = coarseness;
  coarseness = factor;
  try {
    return build();
  } finally {
    coarseness = previous;
  }
}

export const seg = (a, b, ra, rb = ra, color, extra) => ({
  a,
  b,
  ra,
  rb,
  color,
  ...extra,
});

export const ball = (c, r, color, extra) => ({
  c,
  r: typeof r === "number" ? [r, r, r] : r,
  color,
  ...extra,
});

/** Mirror a list of primitives across the YZ plane. */
export const mirrorX = (list) =>
  list.map((p) => {
    const flip = (v) => v && [-v[0], v[1], v[2]];
    return { ...p, a: flip(p.a), b: flip(p.b), c: flip(p.c) };
  });

function distance(p, x, y, z) {
  if (p.c) {
    const [rx, ry, rz] = p.r;
    const dx = x - p.c[0];
    const dy = y - p.c[1];
    const dz = z - p.c[2];
    const k0 = Math.hypot(dx / rx, dy / ry, dz / rz);
    const k1 = Math.hypot(dx / (rx * rx), dy / (ry * ry), dz / (rz * rz));
    return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
  }
  const [ax, ay, az] = p.a;
  const bx = p.b[0] - ax;
  const by = p.b[1] - ay;
  const bz = p.b[2] - az;
  const px = x - ax;
  const py = y - ay;
  const pz = z - az;
  let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return (
    Math.hypot(px - bx * t, py - by * t, pz - bz * t) -
    (p.ra + (p.rb - p.ra) * t)
  );
}

function bounds(prims, pad) {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (const p of prims) {
    if (p.carve) {
      continue;
    }
    for (const [point, r] of p.c
      ? [[p.c, p.r]]
      : [
          [p.a, [p.ra, p.ra, p.ra]],
          [p.b, [p.rb, p.rb, p.rb]],
        ]) {
      box.expandByPoint(
        v.set(point[0] - r[0], point[1] - r[1], point[2] - r[2]),
      );
      box.expandByPoint(
        v.set(point[0] + r[0], point[1] + r[1], point[2] + r[2]),
      );
    }
  }
  return box.expandByScalar(pad);
}

/**
 * @param {Array} prims
 * @param {object} options
 * @param {number} options.cell - grid spacing (mesh resolution)
 * @param {number} [options.blend] - smooth-union radius
 * @param {number} [options.bump] - noise displacement amplitude
 * @param {number} [options.grain] - noise displacement frequency
 * @param {number} [options.tile] - texture repeat size
 * @param {(color: THREE.Color, point: number[], normal: number[]) => void} [options.paint]
 * @returns {THREE.BufferGeometry} non-indexed, with normals, colours and UVs
 */
export function sculpt(
  prims,
  { cell: fine, blend = 0.05, bump = 0, grain = 14, tile = 0.3, paint } = {},
) {
  const cell = fine * DETAIL * coarseness;
  const field = (x, y, z) => {
    let d = 1e3;
    for (const p of prims) {
      const di = distance(p, x, y, z);
      const k = p.blend ?? blend;
      if (p.carve) {
        d = Math.max(d, -di);
        continue;
      }
      const h = Math.max(0, k - Math.abs(d - di)) / k;
      d = Math.min(d, di) - h * h * k * 0.25;
    }
    if (bump) {
      d +=
        bump * noise3(x * grain, y * grain, z * grain) +
        bump * 0.5 * noise3(x * grain * 2.7, y * grain * 2.7, z * grain * 2.7);
    }
    return d;
  };

  const box = bounds(prims, cell * 2 + bump * 2);
  const size = box.getSize(new THREE.Vector3());
  const nx = Math.ceil(size.x / cell) + 1;
  const ny = Math.ceil(size.y / cell) + 1;
  const nz = Math.ceil(size.z / cell) + 1;
  const { x: ox, y: oy, z: oz } = box.min;
  const values = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k);
  // Narrow-band sampling: skip whole blocks that are far from the surface.
  const BLOCK = 4;
  const reach = BLOCK * cell * 1.4 + bump * 2;
  for (let k0 = 0; k0 < nz; k0 += BLOCK) {
    for (let j0 = 0; j0 < ny; j0 += BLOCK) {
      for (let i0 = 0; i0 < nx; i0 += BLOCK) {
        const mid = field(
          ox + (i0 + 1.5) * cell,
          oy + (j0 + 1.5) * cell,
          oz + (k0 + 1.5) * cell,
        );
        for (let k = k0; k < Math.min(k0 + BLOCK, nz); k++) {
          for (let j = j0; j < Math.min(j0 + BLOCK, ny); j++) {
            for (let i = i0; i < Math.min(i0 + BLOCK, nx); i++) {
              values[at(i, j, k)] =
                Math.abs(mid) > reach
                  ? mid
                  : field(ox + i * cell, oy + j * cell, oz + k * cell);
            }
          }
        }
      }
    }
  }

  // One vertex per cell that straddles the surface.
  const vertexOf = new Int32Array(nx * ny * nz).fill(-1);
  const points = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [
    n & 1,
    (n >> 1) & 1,
    n >> 2,
  ]);
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const v = corners.map(([a, b, c]) => values[at(i + a, j + b, k + c)]);
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;
        for (let n = 0; n < 8; n++) {
          for (const bit of [1, 2, 4]) {
            const m = n | bit;
            if (m === n || v[n] < 0 === v[m] < 0) {
              continue;
            }
            const t = v[n] / (v[n] - v[m]);
            sx += corners[n][0] + (corners[m][0] - corners[n][0]) * t;
            sy += corners[n][1] + (corners[m][1] - corners[n][1]) * t;
            sz += corners[n][2] + (corners[m][2] - corners[n][2]) * t;
            count++;
          }
        }
        if (count) {
          vertexOf[at(i, j, k)] = points.length;
          points.push([
            ox + (i + sx / count) * cell,
            oy + (j + sy / count) * cell,
            oz + (k + sz / count) * cell,
          ]);
        }
      }
    }
  }

  const index = [];
  const strides = [1, nx, nx * ny];
  const dims = [nx, ny, nz];
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3;
    const w = (axis + 2) % 3;
    const g = [0, 0, 0];
    for (g[2] = 0; g[2] < nz - 1; g[2]++) {
      for (g[1] = 0; g[1] < ny - 1; g[1]++) {
        for (g[0] = 0; g[0] < nx - 1; g[0]++) {
          if (!g[u] || !g[w] || g[axis] >= dims[axis] - 1) {
            continue;
          }
          const n = at(...g);
          const inside = values[n] < 0;
          if (inside === values[n + strides[axis]] < 0) {
            continue;
          }
          const a = vertexOf[n - strides[u] - strides[w]];
          const b = vertexOf[n - strides[w]];
          const c = vertexOf[n];
          const d = vertexOf[n - strides[u]];
          if (inside) {
            index.push(a, b, c, a, c, d);
          } else {
            index.push(a, c, b, a, d, c);
          }
        }
      }
    }
  }

  // Smooth normals from the field gradient; colour from the nearest parts,
  // darkened where the surface folds in on itself.
  const e = cell * 0.5;
  const tinted = prims
    .filter((p) => p.color !== undefined)
    .map((p) => [p, new THREE.Color(p.color)]);
  const shades = points.map(([x, y, z]) => {
    const n = [
      field(x + e, y, z) - field(x - e, y, z),
      field(x, y + e, z) - field(x, y - e, z),
      field(x, y, z + e) - field(x, y, z - e),
    ];
    const len = Math.hypot(...n) || 1;
    n.forEach((v, i) => (n[i] = v / len));

    const color = new THREE.Color(0, 0, 0);
    let total = 0;
    let nearest = 1e3;
    const near = tinted.map(([p, c]) => {
      const d = distance(p, x, y, z);
      nearest = Math.min(nearest, d);
      return [c, d];
    });
    for (const [c, d] of near) {
      const weight = Math.exp(-(d - nearest) / (cell * 1.2));
      color.r += c.r * weight;
      color.g += c.g * weight;
      color.b += c.b * weight;
      total += weight;
    }
    color.multiplyScalar(total ? 1 / total : 0);
    paint?.(color, [x, y, z], n);

    let ao = 0;
    for (const h of [cell * 2, cell * 5]) {
      const open = field(x + n[0] * h, y + n[1] * h, z + n[2] * h) / h;
      ao += Math.min(1, Math.max(0, open)) / 2;
    }
    color.multiplyScalar(0.35 + 0.65 * ao);
    return { n, color };
  });

  const position = new Float32Array(index.length * 3);
  const normal = new Float32Array(index.length * 3);
  const colors = new Float32Array(index.length * 3);
  index.forEach((v, i) => {
    position.set(points[v], i * 3);
    normal.set(shades[v].n, i * 3);
    shades[v].color.toArray(colors, i * 3);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return boxUVs(geometry, tile);
}

/**
 * Tapered, optionally ridged sweep through `points`.
 * @returns {THREE.BufferGeometry}
 */
export function horn(points, r0, r1 = 0.002, { ridges = 0, sides = 9 } = {}) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
  );
  const rings = ridges ? ridges * 4 : 12;
  const geometry = new THREE.TubeGeometry(curve, rings, 1, sides, false);
  const pos = geometry.attributes.position;
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    curve.getPointAt(t, centre);
    let r = r0 + (r1 - r0) * t;
    if (ridges) {
      r *= 1 + 0.11 * Math.sin(t * ridges * Math.PI * 2);
    }
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      v.fromBufferAttribute(pos, n).sub(centre).multiplyScalar(r).add(centre);
      pos.setXYZ(n, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}
