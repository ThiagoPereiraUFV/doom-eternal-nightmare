/**
 * Demon — an original design: a lean, hunched hunter with digitigrade legs,
 * hooves, hooked claws, swept horns, a spined back and ember-lit fissures.
 * Faces +Z, about 1.75 units to the horn tips.
 */

import * as THREE from "three";
import { sculpt, seg, ball, horn, mirrorX } from "../../../models/sculpt.js";
import { noise3 } from "../../../models/noise.js";
import { solid } from "./rig.js";

const SKIN = 0x6e1c13;
const DARK = 0x3d0d09;
const BELLY = 0x76382a;

function paint(color, [x, y, z]) {
  const mottle = noise3(x * 9, y * 9, z * 9);
  color.multiplyScalar(1 + mottle * 0.35);
  // Charred patches across the hide.
  const char = noise3(x * 4 + 9, y * 4, z * 4);
  if (char > 0.25) {
    color.lerp(new THREE.Color(0x1a0705), Math.min(1, (char - 0.25) * 2.2));
  }
}

const flesh = (prims, cell = 0.017) =>
  sculpt(prims, {
    cell,
    blend: 0.055,
    bump: 0.006,
    grain: 17,
    tile: 0.17,
    paint,
  });

const bone = (list) => solid(list, 0x4a3b30);
const tooth = (list) => solid(list, 0xd8c9a0);

/** Left leg: thigh to the knee, then shank, hock and hoof. */
function leg(side) {
  const x = (v) => v * side;
  const thigh = [
    seg([x(0.15), 0.72, -0.02], [x(0.2), 0.45, 0.14], 0.12, 0.065, SKIN),
    ball([x(0.16), 0.64, 0.02], [0.11, 0.17, 0.12], SKIN),
    ball([x(0.2), 0.45, 0.15], 0.066, DARK),
  ];
  const shin = [
    seg([x(0.2), 0.45, 0.14], [x(0.21), 0.24, -0.1], 0.064, 0.038, SKIN),
    ball([x(0.2), 0.37, 0.03], [0.055, 0.1, 0.07], SKIN),
    seg([x(0.21), 0.24, -0.1], [x(0.22), 0.07, 0.03], 0.038, 0.045, DARK),
  ];
  const hoof = [-0.035, 0.035].map((o) =>
    horn(
      [
        [x(0.22) + o, 0.1, 0.02],
        [x(0.22) + o * 1.3, 0.04, 0.06],
        [x(0.22) + o * 1.5, 0.022, 0.11],
      ],
      0.042,
      0.022,
    ),
  );
  const spur = horn(
    [
      [x(0.21), 0.24, -0.1],
      [x(0.215), 0.22, -0.18],
      [x(0.22), 0.16, -0.21],
    ],
    0.022,
  );
  return {
    thigh: {
      pivot: [x(0.15), 0.72, -0.02],
      meshes: [["body", flesh(thigh)]],
    },
    shin: {
      pivot: [x(0.2), 0.45, 0.14],
      meshes: [
        ["body", flesh(shin)],
        ["horn", bone([...hoof, spur])],
      ],
    },
  };
}

function arm(side) {
  const x = (v) => v * side;
  const upper = [
    ball([x(0.33), 1.17, 0.02], [0.11, 0.12, 0.11], SKIN),
    seg([x(0.33), 1.16, 0.02], [x(0.45), 0.86, -0.02], 0.082, 0.05, SKIN),
    ball([x(0.39), 1.02, 0.02], [0.07, 0.12, 0.075], SKIN),
    ball([x(0.45), 0.86, -0.02], 0.052, DARK),
  ];
  const fore = [
    seg([x(0.45), 0.86, -0.02], [x(0.5), 0.55, 0.14], 0.058, 0.034, SKIN),
    ball([x(0.47), 0.75, 0.04], [0.06, 0.13, 0.06], SKIN),
    ball([x(0.51), 0.51, 0.16], [0.05, 0.06, 0.04], DARK),
  ];
  const claws = [];
  for (let i = 0; i < 4; i++) {
    const thumb = i === 3;
    const bx = thumb ? x(0.47) : x(0.475 + i * 0.033);
    const base = [bx, thumb ? 0.52 : 0.48, thumb ? 0.19 : 0.17];
    const knuckle = [
      bx + x(thumb ? -0.03 : 0.008),
      base[1] - 0.08,
      base[2] + 0.05,
    ];
    fore.push(seg(base, knuckle, 0.019, 0.013, DARK, { blend: 0.02 }));
    claws.push(
      horn(
        [
          knuckle,
          [knuckle[0], knuckle[1] - 0.06, knuckle[2] + 0.03],
          [knuckle[0], knuckle[1] - 0.11, knuckle[2] - 0.005],
        ],
        0.014,
        0.001,
        { sides: 6 },
      ),
    );
  }
  const elbow = horn(
    [
      [x(0.45), 0.87, -0.05],
      [x(0.47), 0.9, -0.13],
      [x(0.49), 0.98, -0.17],
    ],
    0.026,
  );
  return {
    upper: {
      pivot: [x(0.32), 1.18, 0.02],
      meshes: [["body", flesh(upper)]],
    },
    fore: {
      pivot: [x(0.45), 0.86, -0.02],
      meshes: [
        ["body", flesh(fore, 0.013)],
        ["horn", bone([elbow, ...claws])],
      ],
    },
  };
}

function torso() {
  const ribs = [];
  for (let i = 0; i < 4; i++) {
    const y = 1.08 - i * 0.055;
    ribs.push(
      seg(
        [0.04, y, 0.16 - i * 0.008],
        [0.2 - i * 0.022, y - 0.03, 0.08],
        0.016,
        0.012,
        SKIN,
        { blend: 0.025 },
      ),
    );
  }
  const half = [
    ball([0.13, 1.12, 0.08], [0.15, 0.11, 0.1], SKIN),
    ball([0.17, 1.2, -0.06], [0.16, 0.12, 0.12], SKIN),
    seg([0.04, 1.3, -0.04], [0.29, 1.2, -0.01], 0.075, 0.08, SKIN),
    ball([0.1, 0.74, 0], [0.11, 0.12, 0.11], SKIN),
    ...ribs,
  ];
  return [
    seg([0, 0.74, -0.01], [0, 0.98, 0.01], 0.13, 0.11, BELLY),
    ball([0, 1.1, 0], [0.22, 0.2, 0.15], SKIN),
    ball([0, 0.9, 0.06], [0.1, 0.12, 0.08], BELLY),
    seg([0, 1.2, -0.04], [0, 1.37, 0.07], 0.11, 0.08, SKIN),
    // Sunken sternum and abdominal furrow.
    seg([0, 1.14, 0.19], [0, 0.82, 0.17], 0.018, 0.012, undefined, {
      carve: true,
    }),
    ...half,
    ...mirrorX(half),
  ];
}

function spines() {
  const list = [];
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const y = 0.8 + t * 0.52;
    const z = -0.11 - Math.sin(t * Math.PI) * 0.09;
    const s = 0.55 + Math.sin(t * Math.PI) * 0.55;
    list.push(
      horn(
        [
          [0, y, z + 0.04],
          [0, y + 0.04 * s, z - 0.07 * s],
          [0, y + 0.11 * s, z - 0.11 * s],
        ],
        0.026 * s,
        0.001,
        { sides: 7 },
      ),
    );
  }
  return list;
}

function head() {
  const half = [
    ball([0.075, 1.47, 0.14], [0.055, 0.05, 0.06], SKIN),
    seg([0.02, 1.55, 0.17], [0.11, 1.53, 0.12], 0.028, 0.022, DARK),
    seg([0.1, 1.45, 0.08], [0.06, 1.34, 0.19], 0.038, 0.024, SKIN),
    ball([0.055, 1.502, 0.215], 0.031, undefined, { carve: true }),
    ball([0.02, 1.455, 0.292], 0.012, undefined, { carve: true }),
  ];
  const skull = [
    ball([0, 1.52, 0.06], [0.115, 0.11, 0.14], SKIN),
    seg([0, 1.49, 0.14], [0, 1.44, 0.26], 0.064, 0.036, SKIN),
    // Lower jaw and open mouth.
    seg([0, 1.34, 0.12], [0, 1.33, 0.24], 0.055, 0.03, SKIN),
    seg([0, 1.39, 0.16], [0, 1.385, 0.34], 0.03, 0.026, undefined, {
      carve: true,
    }),
    ...half,
    ...mirrorX(half),
  ];
  const horns = [];
  const teeth = [];
  for (const s of [-1, 1]) {
    horns.push(
      horn(
        [
          [s * 0.07, 1.58, 0.08],
          [s * 0.17, 1.68, 0.02],
          [s * 0.21, 1.75, -0.11],
          [s * 0.17, 1.74, -0.23],
        ],
        0.044,
        0.002,
        { ridges: 9 },
      ),
      horn(
        [
          [s * 0.1, 1.52, 0.02],
          [s * 0.18, 1.52, -0.05],
          [s * 0.22, 1.56, -0.11],
        ],
        0.024,
        0.001,
        { ridges: 4 },
      ),
    );
    for (let i = 0; i < 5; i++) {
      const z = 0.27 - i * 0.026;
      const w = 0.012 + i * 0.009;
      const long = i === 1 ? 1.8 : 1;
      teeth.push(
        horn(
          [
            [s * w, 1.42, z],
            [s * w, 1.42 - 0.028 * long, z + 0.006],
          ],
          0.0075,
          0.0008,
          { sides: 5 },
        ),
        horn(
          [
            [s * w * 0.9, 1.355, z - 0.015],
            [s * w * 0.9, 1.355 + 0.024 * long, z - 0.012],
          ],
          0.0065,
          0.0008,
          { sides: 5 },
        ),
      );
    }
  }
  const eyes = [-0.052, 0.052].map((x) =>
    new THREE.SphereGeometry(0.022, 12, 10).translate(x, 1.502, 0.2),
  );
  return [
    ["head", flesh(skull, 0.011)],
    ["horn", bone(horns)],
    ["bone", tooth(teeth)],
    ["eye", solid(eyes)],
  ];
}

export function defineDemon() {
  const legL = leg(-1);
  const legR = leg(1);
  const armL = arm(-1);
  const armR = arm(1);
  const tail = horn(
    [
      [0, 0.74, -0.08],
      [0, 0.52, -0.3],
      [0.05, 0.3, -0.4],
      [0.12, 0.2, -0.54],
      [0.16, 0.28, -0.66],
    ],
    0.055,
    0.004,
    { ridges: 14 },
  );
  return {
    body: {
      pivot: [0, 0.72, 0],
      meshes: [
        ["body", flesh(torso())],
        ["horn", bone(spines())],
      ],
    },
    tail: {
      parent: "body",
      pivot: [0, 0.74, -0.08],
      meshes: [["body", solid([tail], DARK)]],
    },
    head: { parent: "body", pivot: [0, 1.34, 0.03], meshes: head() },
    thighL: legL.thigh,
    shinL: { parent: "thighL", ...legL.shin },
    thighR: legR.thigh,
    shinR: { parent: "thighR", ...legR.shin },
    armL: { parent: "body", ...armL.upper },
    foreL: { parent: "armL", ...armL.fore },
    armR: { parent: "body", ...armR.upper },
    foreR: { parent: "armR", ...armR.fore },
  };
}
