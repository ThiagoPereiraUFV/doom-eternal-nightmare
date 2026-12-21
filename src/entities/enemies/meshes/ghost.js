/**
 * Ghost — an original design: a drowned-looking wraith in a tattered hooded
 * shroud, with a gaunt skull and long skeletal hands. Faces +Z and floats.
 */

import * as THREE from "three";
import { sculpt, seg, ball, horn, mirrorX } from "../../../models/sculpt.js";
import { noise3 } from "../../../models/noise.js";
import { solid } from "./rig.js";

/**
 * A draped sheet: rings of [y, radiusX, radiusZ, centreZ] with deepening
 * folds and a ragged hem. `opening` leaves a gap (radians) at the front.
 */
function drape(rings, { folds = 9, opening = 0, ragged = 0, seed = 0 } = {}) {
  const sides = 72;
  const steps = 26;
  const curve = (column) =>
    new THREE.SplineCurve(rings.map((r, i) => new THREE.Vector2(i, r[column])));
  const columns = [0, 1, 2, 3].map(curve);
  const position = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [y, rx, rz, cz] = columns.map((c) => c.getPoint(t).y);
    for (let j = 0; j <= sides; j++) {
      const a =
        opening / 2 + (j / sides) * (Math.PI * 2 - opening) + Math.PI / 2;
      const wrap = (j % sides) / sides;
      const fold =
        1 +
        t * 0.16 * Math.sin(wrap * Math.PI * 2 * folds + seed) +
        0.1 * noise3(wrap * 11, t * 5 + seed, 0);
      const torn =
        ragged *
        Math.max(0, t - 0.62) *
        (noise3(j * 0.55, seed, 3) + noise3(j * 0.19, seed, 7));
      // Angle zero of the opening faces +Z.
      position.push(
        Math.cos(a) * rx * fold,
        y + torn,
        cz + Math.sin(a) * rz * fold,
      );
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j;
      const b = a + sides + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(position, 3),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Tint a geometry from `top` down to `bottom` along its height. */
function fade(geometry, top, bottom) {
  const a = new THREE.Color(top);
  const b = new THREE.Color(bottom);
  const pos = geometry.attributes.position;
  const color = geometry.attributes.color;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) - 0.05) / 0.8, 0, 1);
    c.copy(b).lerp(a, t);
    c.toArray(color.array, i * 3);
  }
  return geometry;
}

const shroud = (g) => fade(solid([g], 0xffffff, 0.2), 0x8fa9bd, 0x14283c);

function skull() {
  const half = [
    ball([0.05, 0.775, 0.085], [0.036, 0.026, 0.03], 0xaebfc4),
    ball([0.04, 0.825, 0.115], [0.031, 0.027, 0.045], undefined, {
      carve: true,
    }),
    ball([0.082, 0.745, 0.11], [0.026, 0.028, 0.035], undefined, {
      carve: true,
    }),
  ];
  return sculpt(
    [
      ball([0, 0.835, 0.03], [0.09, 0.098, 0.096], 0xaebfc4),
      seg([-0.052, 0.853, 0.1], [0.052, 0.853, 0.1], 0.017, 0.017, 0xaebfc4),
      ball([0, 0.755, 0.08], [0.048, 0.034, 0.042], 0x8da0a8),
      ball([0, 0.782, 0.128], [0.012, 0.02, 0.018], undefined, {
        carve: true,
      }),
      // Screaming jaw.
      seg([-0.045, 0.72, 0.06], [0, 0.665, 0.105], 0.016, 0.018, 0x8da0a8),
      seg([0.045, 0.72, 0.06], [0, 0.665, 0.105], 0.016, 0.018, 0x8da0a8),
      ...half,
      ...mirrorX(half),
    ],
    { cell: 0.007, blend: 0.02, bump: 0.0025, grain: 30, tile: 0.1 },
  );
}

function hand(side) {
  const x = (v) => v * side;
  const wrist = [x(0.45), 0.55, 0.2];
  const parts = [
    seg([x(0.36), 0.6, 0.11], wrist, 0.018, 0.013, 0x9fb4bd),
    ball([x(0.465), 0.535, 0.215], [0.026, 0.017, 0.028], 0x9fb4bd),
  ];
  for (let i = 0; i < 4; i++) {
    const spread = (i - 1.5) * 0.028;
    const mid = [x(0.53) + x(spread * 0.6), 0.52 + spread * 0.5, 0.26 - spread];
    const tip = [x(0.55) + x(spread), 0.45 + spread * 0.9, 0.3 - spread];
    parts.push(
      seg([x(0.47), 0.535 + spread * 0.3, 0.22], mid, 0.009, 0.0075, 0x9fb4bd, {
        blend: 0.008,
      }),
      seg(mid, tip, 0.0075, 0.003, 0x44606e, { blend: 0.006 }),
    );
  }
  return sculpt(parts, { cell: 0.0065, blend: 0.012, tile: 0.1 });
}

function sleeve(side) {
  const path = new THREE.CatmullRomCurve3(
    [
      [0.15, 0.66, 0],
      [0.27, 0.64, 0.03],
      [0.37, 0.59, 0.12],
    ].map(([x, y, z]) => new THREE.Vector3(x * side, y, z)),
  );
  // A flaring, ragged cuff swept along the arm.
  const rings = 10;
  const geometry = new THREE.TubeGeometry(path, rings, 1, 18, false);
  const pos = geometry.attributes.position;
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    path.getPointAt(t, centre);
    for (let j = 0; j <= 18; j++) {
      const n = i * 19 + j;
      const r = 0.05 + t * t * 0.055;
      v.fromBufferAttribute(pos, n)
        .sub(centre)
        .multiplyScalar(r * (1 + 0.2 * Math.sin((j % 18) * 2.1) * t));
      const drop = v.y < 0 ? 1 + t * 1.6 + (j % 3) * t * 0.4 : 1;
      v.y *= drop;
      v.add(centre);
      pos.setXYZ(n, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function defineGhost() {
  const hood = drape(
    [
      [0.985, 0.004, 0.004, -0.02],
      [0.955, 0.1, 0.1, -0.01],
      [0.86, 0.145, 0.15, 0.005],
      [0.73, 0.125, 0.125, 0],
      [0.66, 0.17, 0.13, -0.01],
    ],
    { folds: 5, opening: 2.3, seed: 2 },
  );
  const robe = drape(
    [
      [0.71, 0.09, 0.08, 0],
      [0.65, 0.2, 0.12, -0.01],
      [0.46, 0.17, 0.13, -0.02],
      [0.27, 0.19, 0.16, -0.07],
      [0.1, 0.2, 0.18, -0.16],
    ],
    { ragged: 0.34, seed: 1 },
  );
  const under = drape(
    [
      [0.66, 0.09, 0.07, 0],
      [0.45, 0.1, 0.08, -0.03],
      [0.24, 0.09, 0.07, -0.11],
      [-0.06, 0.02, 0.02, -0.27],
    ],
    { folds: 4, ragged: 0.3, seed: 5 },
  );
  const wisps = [-1, 0, 1].map((s) =>
    horn(
      [
        [s * 0.07, 0.25, -0.06],
        [s * 0.13, 0.13, -0.18],
        [s * 0.08, 0.07, -0.32],
        [s * 0.16, 0.1, -0.44],
      ],
      0.022,
      0.001,
    ),
  );
  const teeth = [];
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.0095;
    teeth.push(
      horn(
        [
          [x, 0.742, 0.118 - Math.abs(i) * 0.004],
          [x, 0.722 - (Math.abs(i) === 2 ? 0.008 : 0), 0.12],
        ],
        0.004,
        0.0008,
        { sides: 5 },
      ),
    );
  }
  const eyes = [-0.04, 0.04].map((x) =>
    new THREE.SphereGeometry(0.013, 10, 8).translate(x, 0.823, 0.1),
  );
  const arm = (side) => ({
    parent: "body",
    pivot: [0.15 * side, 0.65, 0],
    meshes: [
      ["body", shroud(sleeve(side))],
      ["head", hand(side)],
    ],
  });
  return {
    body: {
      pivot: [0, 0.6, 0],
      meshes: [["body", shroud(robe)]],
    },
    tail: {
      parent: "body",
      pivot: [0, 0.55, 0],
      meshes: [
        ["body", shroud(under)],
        ["horn", solid(wisps, 0x35607a)],
      ],
    },
    head: {
      parent: "body",
      pivot: [0, 0.7, 0],
      meshes: [
        ["body", shroud(hood)],
        ["head", skull()],
        ["bone", solid(teeth, 0x9fb0b4)],
        ["eye", solid(eyes)],
      ],
    },
    armL: arm(-1),
    armR: arm(1),
  };
}
