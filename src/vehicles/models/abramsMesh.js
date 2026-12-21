/**
 * M1A2 main battle tank, built from its published proportions (7.93 m hull,
 * 3.66 m wide, 2.44 m to the turret roof, seven road wheels a side, 120 mm
 * L/44 gun) at about 0.625 world units per metre.
 *
 * Coordinates: ground at y = 0, hull centre at x = z = 0, gun along +Z,
 * +X is the vehicle's left.
 */

import * as THREE from "three";
import { Kit } from "../../models/Kit.js";
import { pbr } from "../../models/textures.js";

let materials = null;

function tankMaterials() {
  materials ??= {
    paint: pbr("paint", 0xa99671, { metalness: 0.25, size: 512 }),
    trim: pbr("paint", 0x8a7a5c, { metalness: 0.3 }),
    steel: pbr("metal", 0x57534b, { metalness: 0.75, roughness: 0.75 }),
    black: pbr("metal", 0x24231f, { metalness: 0.6, roughness: 0.7 }),
    rubber: pbr("stipple", 0x1c1b19, { bump: 0.8 }),
    canvas: pbr("canvas", 0x6f6648, { bump: 1.2 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x1b2e3c,
      roughness: 0.06,
      metalness: 0.85,
    }),
    lamp: new THREE.MeshStandardMaterial({
      color: 0xfff2cc,
      emissive: 0xffdd99,
      emissiveIntensity: 0.5,
    }),
  };
  return materials;
}

const newKit = () => new Kit({ tile: 0.9, unit: 0.625 });

/** Side outline in [z, y] extruded across the width. */
function side(k, points, width, material, options) {
  const flipped = points.map((p) =>
    p.length === 4 ? [-p[0], p[1], -p[2], p[3]] : [-p[0], p[1]],
  );
  k.profile(flipped, width, material, options);
}

/** Cylinder lying across the vehicle (axis along X). */
function across(k, x0, x1, y, z, radius, material, segments = 24) {
  k.cyl([x0, y, z], [x1, y, z], radius, material, radius, segments);
}

// ─── Running gear ────────────────────────────────────────────────────────

const TRACK_X = 0.95;
const TRACK_WIDTH = 0.4;
const ROAD_WHEELS = [-1.62, -1.09, -0.56, -0.03, 0.5, 1.03, 1.56];
const ROAD = { y: 0.255, r: 0.205 };
const SPROCKET = { z: -2.2, y: 0.4, r: 0.205 };
const IDLER = { z: 2.14, y: 0.37, r: 0.18 };

/** Closed [z, y] path the track follows around the wheels. */
function trackPath() {
  const points = [];
  const arc = (z, y, r, from, to) => {
    for (let i = 0; i <= 8; i++) {
      const a = from + ((to - from) * i) / 8;
      points.push([z + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
  };
  const PAD = 0.028;
  const first = ROAD_WHEELS[0];
  const last = ROAD_WHEELS[ROAD_WHEELS.length - 1];
  // Bottom run forward, up over the idler, back along the top, down around
  // the sprocket.
  points.push([first, ROAD.y - ROAD.r - PAD]);
  points.push([last, ROAD.y - ROAD.r - PAD]);
  arc(IDLER.z, IDLER.y, IDLER.r + PAD, -1.15, 1.57);
  points.push([0.6, 0.55], [-0.9, 0.555]);
  arc(SPROCKET.z, SPROCKET.y, SPROCKET.r + PAD, 1.57, 4.25);
  return points;
}

function tracks(k, m) {
  const path = trackPath();
  const curve = new THREE.CurvePath();
  for (let i = 0; i < path.length; i++) {
    const [z0, y0] = path[i];
    const [z1, y1] = path[(i + 1) % path.length];
    curve.add(
      new THREE.LineCurve3(
        new THREE.Vector3(0, y0, z0),
        new THREE.Vector3(0, y1, z1),
      ),
    );
  }
  const count = Math.round(curve.getLength() / 0.115);
  for (let i = 0; i < count; i++) {
    const p = curve.getPointAt(i / count);
    const t = curve.getTangentAt(i / count);
    const rot = [-Math.atan2(t.y, t.z), 0, 0];
    for (const x of [-TRACK_X, TRACK_X]) {
      const link = (w, h, d, material, dx, dy) => {
        const g = new THREE.BoxGeometry(w, h, d);
        g.translate(dx, dy, 0);
        k.add(g, material, { rot, at: [x, p.y, p.z] });
      };
      link(TRACK_WIDTH, 0.034, 0.094, m.black, 0, 0);
      // Rubber ground pad, centre guide horn and end connectors.
      link(TRACK_WIDTH * 0.66, 0.018, 0.074, m.rubber, 0, -0.024);
      link(0.04, 0.055, 0.036, m.steel, 0, 0.04);
      link(0.028, 0.044, 0.05, m.steel, TRACK_WIDTH * 0.52, 0);
      link(0.028, 0.044, 0.05, m.steel, -TRACK_WIDTH * 0.52, 0);
    }
  }
}

function wheels(k, m) {
  for (const s of [-1, 1]) {
    const inner = s * (TRACK_X - 0.15);
    const outer = s * (TRACK_X + 0.15);
    const disc = (z, y, r) => {
      // Paired rubber-tyred discs with a dished hub.
      for (const [a, b] of [
        [inner, s * (TRACK_X - 0.05)],
        [s * (TRACK_X + 0.05), outer],
      ]) {
        across(k, a, b, y, z, r, m.rubber, 32);
        across(k, a - s * 0.004, b + s * 0.004, y, z, r * 0.8, m.paint, 32);
      }
      across(k, outer, outer + s * 0.02, y, z, r * 0.56, m.trim);
      across(k, outer, outer + s * 0.06, y, z, r * 0.24, m.paint);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        across(
          k,
          outer,
          outer + s * 0.035,
          y + Math.sin(a) * r * 0.4,
          z + Math.cos(a) * r * 0.4,
          0.012,
          m.steel,
          8,
        );
      }
    };
    ROAD_WHEELS.forEach((z) => {
      disc(z, ROAD.y, ROAD.r);
      k.cyl([s * 0.74, 0.34, z + 0.2], [s * 0.8, ROAD.y, z], 0.045, m.steel);
    });
    disc(IDLER.z, IDLER.y, IDLER.r);
    // Toothed drive sprocket.
    across(k, inner, outer, SPROCKET.y, SPROCKET.z, 0.1, m.steel);
    for (const x of [inner + s * 0.02, outer - s * 0.02]) {
      const { y, z, r } = SPROCKET;
      across(k, x - s * 0.018, x + s * 0.018, y, z, r * 0.86, m.paint);
      for (let i = 0; i < 11; i++) {
        const a = (i * Math.PI * 2) / 11;
        k.box(
          0.036,
          0.05,
          0.05,
          m.steel,
          [x, y + Math.sin(a) * r * 0.92, z + Math.cos(a) * r * 0.92],
          { r: 0.01, rot: [-a, 0, 0] },
        );
      }
    }
    across(k, outer, outer + s * 0.05, SPROCKET.y, SPROCKET.z, 0.08, m.trim);
  }
}

// ─── Hull ────────────────────────────────────────────────────────────────

function hull(k, m) {
  // Belly between the tracks, with the long shallow glacis.
  side(
    k,
    [
      [-2.45, 0.34],
      [-2.2, 0.17],
      [1.95, 0.17],
      [2.5, 0.55],
      [2.5, 0.62],
      [-2.5, 0.64],
    ],
    1.44,
    m.paint,
    { bevel: 0.03 },
  );
  // Sponsons and deck, overhanging the tracks.
  side(
    k,
    [
      [-2.52, 0.62],
      [2.54, 0.6],
      [2.54, 0.66],
      [1.25, 0.9],
      [-1.05, 0.91],
      [-1.15, 0.97],
      [-2.52, 0.97],
    ],
    2.24,
    m.paint,
    { bevel: 0.035 },
  );
  // Driver's hatch and vision blocks.
  k.cyl([0, 0.82, 1.56], [0, 0.875, 1.57], 0.25, m.trim);
  for (const [x, z] of [
    [-0.17, 1.77],
    [0, 1.82],
    [0.17, 1.77],
  ]) {
    k.box(0.13, 0.06, 0.07, m.steel, [x, 0.83, z], { r: 0.012 });
    k.box(0.1, 0.03, 0.01, m.glass, [x, 0.835, z + 0.037], { r: 0.004 });
  }
  // Glacis splash strip, lamps with guards and tow eyes.
  k.box(2.0, 0.035, 0.04, m.trim, [0, 0.785, 1.92], { r: 0.01 });
  for (const s of [-1, 1]) {
    k.box(0.22, 0.09, 0.12, m.trim, [s * 0.86, 0.745, 2.28], { r: 0.02 });
    for (const dx of [-0.05, 0.05]) {
      k.cyl(
        [s * 0.86 + dx, 0.75, 2.33],
        [s * 0.86 + dx, 0.75, 2.355],
        0.032,
        m.lamp,
      );
    }
    k.wire(
      [
        [s * 0.73, 0.69, 2.36],
        [s * 0.76, 0.85, 2.33],
        [s * 0.96, 0.85, 2.33],
        [s * 0.99, 0.69, 2.36],
      ],
      0.013,
      m.steel,
    );
    k.add(new k.Torus(0.06, 0.022, 8, 20), m.steel, {
      at: [s * 0.55, 0.47, 2.46],
      rot: [0, Math.PI / 2, 0],
    });
    k.add(new k.Torus(0.06, 0.022, 8, 20), m.steel, {
      at: [s * 0.62, 0.5, -2.52],
      rot: [0, Math.PI / 2, 0],
    });
    // Front mud guard and rear flap.
    k.box(0.46, 0.03, 0.3, m.paint, [s * 0.95, 0.645, 2.4], { r: 0.01 });
    k.box(0.42, 0.34, 0.025, m.rubber, [s * 0.95, 0.45, -2.53], { r: 0.008 });
    // Tail lamps.
    k.box(0.16, 0.09, 0.05, m.trim, [s * 0.92, 0.82, -2.53], { r: 0.012 });
    k.box(0.05, 0.04, 0.01, m.glass, [s * 0.92, 0.82, -2.558], { r: 0.003 });
  }
  // Exhaust grille in the rear plate.
  k.box(1.34, 0.28, 0.03, m.black, [0, 0.79, -2.525], { r: 0.008 });
  for (let i = 0; i < 6; i++) {
    k.box(1.3, 0.018, 0.035, m.steel, [0, 0.68 + i * 0.044, -2.545], {
      r: 0.005,
      rot: [0.5, 0, 0],
    });
  }
  // Engine deck: louvred panels, access hatches and fuel caps.
  for (const x of [-0.6, 0, 0.6]) {
    k.box(0.52, 0.02, 0.78, m.trim, [x, 0.975, -1.98], { r: 0.006 });
    for (let i = 0; i < 9; i++) {
      k.box(0.44, 0.016, 0.035, m.black, [x, 0.988, -2.31 + i * 0.082], {
        r: 0.004,
      });
    }
  }
  for (const s of [-1, 1]) {
    k.cyl([s * 0.95, 0.96, -1.45], [s * 0.95, 0.99, -1.45], 0.085, m.steel);
    k.box(0.3, 0.015, 0.5, m.trim, [s * 0.93, 0.915, 0.95], { r: 0.005 });
    // Stowed tools.
    k.cyl([s * 1.03, 0.94, 0.2], [s * 1.03, 0.94, 1.1], 0.016, m.steel);
    k.box(0.09, 0.03, 0.16, m.black, [s * 1.03, 0.94, 1.18], { r: 0.008 });
  }
}

/** Segmented armoured side skirts with bolts and hand slots. */
function skirts(k, m) {
  const edges = [-2.3, -1.55, -0.8, -0.05, 0.7, 1.45, 2.3];
  for (const s of [-1, 1]) {
    for (let i = 0; i < edges.length - 1; i++) {
      const z0 = edges[i] + 0.008;
      const z1 = edges[i + 1] - 0.008;
      const front = i === edges.length - 2;
      side(
        k,
        [
          [z0, 0.4],
          [front ? z1 - 0.34 : z1, 0.4],
          [z1, front ? 0.6 : 0.4],
          [z1, 0.76],
          [z0, 0.76],
        ],
        i >= 4 ? 0.085 : 0.045,
        m.paint,
        { x: s * 1.18, bevel: 0.012 },
      );
      const x = s * (i >= 4 ? 1.224 : 1.204);
      for (const z of [z0 + 0.07, z1 - 0.09]) {
        k.cyl([x, 0.71, z], [x + s * 0.012, 0.71, z], 0.018, m.steel);
      }
      k.box(0.012, 0.03, 0.12, m.black, [x, 0.6, (z0 + z1) / 2], {
        r: 0.004,
      });
    }
  }
}

// ─── Turret ──────────────────────────────────────────────────────────────

/** Commander's (left) and loader's (right) hatch centres. */
export const HATCHES = [
  { x: 0.42, z: 0.37 },
  { x: -0.34, z: 0.455 },
];

function machineGun(k, m, x, y, z, length) {
  k.cyl([x, y - 0.12, z], [x, y, z], 0.022, m.steel);
  k.box(0.085, 0.085, 0.26, m.black, [x, y + 0.03, z], { r: 0.012 });
  k.cyl([x, y + 0.035, z + 0.13], [x, y + 0.035, z + length], 0.016, m.black);
  k.cyl(
    [x, y + 0.035, z + 0.13],
    [x, y + 0.035, z + length * 0.55],
    0.028,
    m.steel,
    0.028,
    12,
  );
  k.box(0.11, 0.1, 0.12, m.trim, [x + 0.1, y + 0.015, z], { r: 0.012 });
  for (const dx of [-0.02, 0.02]) {
    k.box(0.015, 0.07, 0.02, m.black, [x + dx, y + 0.03, z - 0.15], {
      r: 0.004,
    });
  }
}

function turret(k, m) {
  // Turret ring.
  k.cyl([0, 0.88, 0.2], [0, 0.99, 0.2], 0.9, m.trim, 0.9, 48);
  // Wedge-shaped front cheeks either side of the gun slot.
  for (const s of [-1, 1]) {
    k.hull(
      [
        [s * 0.19, 0.95, 1.55],
        [s * 0.62, 0.94, 1.32],
        [s * 1.06, 0.97, 0.5],
        [s * 1.09, 0.98, -0.5],
        [s * 0.19, 0.95, -0.5],
        [s * 0.19, 1.47, 1.3],
        [s * 0.58, 1.52, 1.07],
        [s * 0.93, 1.55, 0.42],
        [s * 0.98, 1.56, -0.5],
        [s * 0.19, 1.54, -0.5],
      ],
      m.paint,
    );
    // Cheek armour seam and lifting eye.
    k.add(new k.Torus(0.035, 0.011, 8, 16), m.steel, {
      at: [s * 0.62, 1.54, 0.85],
    });
  }
  // Breech block behind the gun slot and the rear bustle.
  k.hull(
    [-1, 1].flatMap((s) => [
      [s * 0.2, 0.96, 0.7],
      [s * 0.2, 1.53, 0.7],
      [s * 0.2, 0.96, -0.5],
      [s * 0.2, 1.54, -0.5],
    ]),
    m.paint,
  );
  k.hull(
    [-1, 1].flatMap((s) => [
      [s * 1.09, 0.98, -0.49],
      [s * 0.98, 1.56, -0.49],
      [s * 1.07, 1.04, -1.55],
      [s * 1.0, 1.55, -1.55],
      [s * 0.92, 1.06, -1.72],
      [s * 0.9, 1.52, -1.72],
    ]),
    m.paint,
  );
  // Blow-off panels on the bustle roof.
  for (const x of [-0.45, 0.45]) {
    k.box(0.74, 0.025, 0.78, m.trim, [x, 1.56, -1.12], { r: 0.008 });
    for (const dx of [-0.32, 0.32]) {
      for (const dz of [-0.33, 0, 0.33]) {
        k.cyl(
          [x + dx, 1.56, -1.12 + dz],
          [x + dx, 1.585, -1.12 + dz],
          0.018,
          m.steel,
        );
      }
    }
  }
  // Bustle rack with stowed packs.
  for (const y of [1.1, 1.3, 1.48]) {
    k.wire(
      [
        [-1.07, y, -1.35],
        [-1.07, y, -2.02],
        [-0.9, y, -2.1],
        [0.9, y, -2.1],
        [1.07, y, -2.02],
        [1.07, y, -1.35],
      ],
      0.016,
      m.steel,
      64,
    );
  }
  for (const x of [-1.07, -0.72, -0.36, 0, 0.36, 0.72, 1.07]) {
    const z = Math.abs(x) > 1 ? -2.0 : -2.1;
    k.cyl([x, 1.08, z], [x, 1.49, z], 0.013, m.steel);
  }
  k.box(1.9, 0.015, 0.36, m.black, [0, 1.09, -1.9], { r: 0.004 });
  for (const [x, w, h] of [
    [-0.66, 0.5, 0.27],
    [-0.1, 0.55, 0.22],
    [0.55, 0.66, 0.3],
  ]) {
    k.box(w, h, 0.28, m.canvas, [x, 1.1 + h / 2, -1.9], { r: 0.09 });
    k.box(0.03, h + 0.01, 0.29, m.black, [x + w * 0.22, 1.1 + h / 2, -1.9], {
      r: 0.008,
    });
  }
  // Side stowage boxes and ammunition cans.
  for (const s of [-1, 1]) {
    k.box(0.14, 0.3, 0.8, m.trim, [s * 1.1, 1.24, -1.0], { r: 0.025 });
    for (const z of [-1.25, -0.75]) {
      k.box(0.015, 0.05, 0.08, m.black, [s * 1.178, 1.34, z], { r: 0.004 });
    }
    // Smoke grenade dischargers.
    k.box(0.06, 0.16, 0.34, m.trim, [s * 1.07, 1.33, 0.26], { r: 0.012 });
    for (let i = 0; i < 3; i++) {
      for (const y of [1.3, 1.39]) {
        const z = 0.14 + i * 0.12;
        k.cyl(
          [s * 1.08, y, z],
          [s * 1.2, y + 0.07, z + 0.06],
          0.036,
          m.black,
          0.036,
          12,
        );
      }
    }
  }
  // Hatches: coaming, periscopes and the lid swung open behind the rider.
  HATCHES.forEach(({ x, z }, i) => {
    k.tube(-0.001, 0.001, 0.2, 0.19, m.black, { x, y: 1.56 });
    k.add(new k.Torus(0.21, 0.038, 10, 32), m.trim, {
      at: [x, 1.565, z],
      rot: [Math.PI / 2, 0, 0],
    });
    k.cyl([x, 1.52, z], [x, 1.556, z], 0.18, m.black);
    if (i === 0) {
      for (let n = 0; n < 6; n++) {
        const a = -0.6 + n * 0.86;
        k.box(
          0.09,
          0.06,
          0.05,
          m.glass,
          [x + Math.sin(a) * 0.265, 1.585, z + Math.cos(a) * 0.265],
          { r: 0.01, rot: [0, a, 0] },
        );
      }
    }
    k.cyl([x, 1.6, z - 0.33], [x, 1.66, z - 0.55], 0.18, m.paint);
  });
  machineGun(k, m, HATCHES[0].x + 0.24, 1.72, HATCHES[0].z + 0.24, 0.68);
  machineGun(k, m, HATCHES[1].x - 0.24, 1.69, HATCHES[1].z + 0.2, 0.56);
  // Gunner's primary sight and commander's independent viewer.
  k.box(0.36, 0.2, 0.36, m.paint, [-0.55, 1.64, 0.92], { r: 0.03 });
  k.box(0.26, 0.11, 0.015, m.glass, [-0.55, 1.65, 1.105], { r: 0.004 });
  k.cyl([0.55, 1.53, 0.92], [0.55, 1.66, 0.92], 0.13, m.trim);
  k.cyl([0.55, 1.66, 0.92], [0.55, 1.82, 0.92], 0.11, m.paint);
  k.box(0.13, 0.08, 0.015, m.glass, [0.55, 1.75, 1.028], { r: 0.004 });
  // Wind sensor and two whip antennas, kept under the ceiling.
  k.cyl([0, 1.55, -0.62], [0, 1.82, -0.62], 0.016, m.steel);
  k.cyl([0, 1.82, -0.62], [0, 1.9, -0.62], 0.032, m.black);
  for (const x of [-0.82, 0.82]) {
    k.cyl([x, 1.55, -1.55], [x, 1.66, -1.55], 0.04, m.trim);
    k.cyl([x, 1.66, -1.55], [x * 1.04, 1.97, -1.72], 0.009, m.black, 0.004);
  }
}

// ─── Main gun ────────────────────────────────────────────────────────────

/**
 * Mantlet, thermal-sleeved barrel, bore evacuator and muzzle reference
 * sensor around the trunnion at (0, `y`, `z`), ending at `tipZ`.
 */
function gun(k, m, { y, z, tipZ, tipRadius }) {
  k.hull(
    [-1, 1].flatMap((s) => [
      [s * 0.175, y - 0.16, z - 0.1],
      [s * 0.175, y + 0.17, z - 0.1],
      [s * 0.17, y - 0.15, z + 0.3],
      [s * 0.17, y + 0.15, z + 0.3],
      [s * 0.11, y - 0.1, z + 0.52],
      [s * 0.11, y + 0.1, z + 0.52],
    ]),
    m.paint,
  );
  k.box(0.05, 0.05, 0.02, m.black, [0.1, y + 0.04, z + 0.525], { r: 0.006 });
  // Lathe outlines are written in "forward" distance, f = -z.
  const barrel = new THREE.LatheGeometry(
    [
      [z + 0.45, 0.1],
      [z + 0.62, 0.082],
      [z + 1.14, 0.078],
      [z + 1.2, 0.112],
      [z + 1.62, 0.112],
      [z + 1.68, 0.072],
      [tipZ - 0.12, 0.062],
      [tipZ - 0.1, tipRadius + 0.01],
      [tipZ, tipRadius + 0.01],
      [tipZ, tipRadius * 0.68],
      [tipZ - 0.3, tipRadius * 0.68],
    ].map(([f, r]) => new THREE.Vector2(r, f)),
    28,
  );
  barrel.rotateX(Math.PI / 2);
  k.add(barrel, m.paint, { at: [0, y, 0] });
  // Thermal sleeve straps.
  for (const at of [z + 0.7, z + 0.98, z + 1.88, z + 2.12]) {
    k.add(new k.Torus(0.072, 0.011, 8, 24), m.trim, { at: [0, y, at] });
  }
  k.add(new k.Sphere(1, 4, 2), m.black, {
    at: [0, y, tipZ - 0.29],
    scale: [tipRadius * 0.68, tipRadius * 0.68, 0.001],
  });
  k.box(0.035, 0.05, 0.09, m.black, [0, y + tipRadius + 0.02, tipZ - 0.06], {
    r: 0.006,
  });
}

/**
 * @param {{ y: number, z: number, tipZ: number, tipRadius: number }} trunnion
 * @returns {{ hull: THREE.Group, turret: THREE.Group, gun: THREE.Group }}
 *   all authored in vehicle coordinates
 */
export function buildAbrams(trunnion) {
  const m = tankMaterials();
  const k = newKit();

  hull(k, m);
  skirts(k, m);
  wheels(k, m);
  tracks(k, m);
  const hullGroup = k.build();

  turret(k, m);
  const turretGroup = k.build();

  gun(k, m, trunnion);
  return { hull: hullGroup, turret: turretGroup, gun: k.build() };
}
