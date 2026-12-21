/**
 * Brute — an original design: a hulking knuckle-dragger with a sunken head,
 * jutting tusks, slabs of muscle and bony plates over the shoulders and back.
 * Faces +Z and stays just under the 2-unit ceiling.
 */

import * as THREE from "three";
import { sculpt, seg, ball, horn, mirrorX } from "../../../models/sculpt.js";
import { noise3 } from "../../../models/noise.js";
import { solid } from "./rig.js";

const HIDE = 0x5c3d2d;
const DARK = 0x33211a;
const PALE = 0x705040;

function paint(color, [x, y, z], n) {
  color.multiplyScalar(1 + noise3(x * 7, y * 7, z * 7) * 0.3);
  // Weathered, darker back; scarred patches.
  if (n[2] < 0) {
    color.multiplyScalar(1 + n[2] * 0.35);
  }
  if (noise3(x * 5 + 4, y * 11, z * 5) > 0.45) {
    color.lerp(new THREE.Color(0x9a6a5c), 0.45);
  }
}

const flesh = (prims, cell = 0.024) =>
  sculpt(prims, {
    cell,
    blend: 0.08,
    bump: 0.01,
    grain: 11,
    tile: 0.24,
    paint,
  });

const plate = (list) => solid(list, 0x776450, 0.2);

function leg(side) {
  const x = (v) => v * side;
  const thigh = [
    seg([x(0.23), 0.72, -0.04], [x(0.3), 0.42, 0.04], 0.19, 0.12, HIDE),
    ball([x(0.26), 0.62, 0.02], [0.17, 0.2, 0.18], HIDE),
  ];
  const shin = [
    seg([x(0.3), 0.42, 0.04], [x(0.32), 0.1, -0.04], 0.12, 0.095, HIDE),
    ball([x(0.31), 0.3, -0.06], [0.12, 0.14, 0.12], HIDE),
    ball([x(0.33), 0.07, 0.06], [0.14, 0.075, 0.2], DARK),
  ];
  const toes = [-0.08, 0, 0.08].map((o) => {
    shin.push(
      seg(
        [x(0.33) + o, 0.06, 0.16],
        [x(0.33) + o * 1.2, 0.04, 0.26],
        0.045,
        0.034,
        DARK,
        { blend: 0.02 },
      ),
    );
    return horn(
      [
        [x(0.33) + o * 1.2, 0.055, 0.26],
        [x(0.33) + o * 1.3, 0.05, 0.31],
        [x(0.33) + o * 1.35, 0.012, 0.34],
      ],
      0.028,
      0.001,
      { sides: 6 },
    );
  });
  return {
    thigh: {
      pivot: [x(0.23), 0.72, -0.04],
      meshes: [["body", flesh(thigh)]],
    },
    shin: {
      pivot: [x(0.3), 0.42, 0.04],
      meshes: [
        ["body", flesh(shin, 0.02)],
        ["horn", plate(toes)],
      ],
    },
  };
}

function arm(side) {
  const x = (v) => v * side;
  const upper = [
    ball([x(0.6), 1.42, -0.02], [0.23, 0.22, 0.22], HIDE),
    seg([x(0.62), 1.35, 0], [x(0.78), 0.95, -0.02], 0.17, 0.11, HIDE),
    ball([x(0.69), 1.17, 0.04], [0.15, 0.2, 0.16], HIDE),
    ball([x(0.78), 0.95, -0.03], 0.115, DARK),
  ];
  const fore = [
    seg([x(0.78), 0.95, -0.02], [x(0.84), 0.42, 0.14], 0.11, 0.095, HIDE),
    ball([x(0.82), 0.68, 0.07], [0.165, 0.22, 0.165], HIDE),
    ball([x(0.85), 0.3, 0.17], [0.14, 0.13, 0.13], DARK),
  ];
  const nails = [];
  for (let i = 0; i < 4; i++) {
    const fx = x(0.76 + i * 0.062);
    fore.push(
      seg([fx, 0.27, 0.24], [fx, 0.13, 0.27], 0.042, 0.036, DARK, {
        blend: 0.018,
      }),
      seg([fx, 0.13, 0.27], [fx, 0.09, 0.17], 0.036, 0.028, DARK, {
        blend: 0.018,
      }),
    );
    nails.push(
      horn(
        [
          [fx, 0.1, 0.18],
          [fx, 0.05, 0.14],
          [fx, 0.02, 0.1],
        ],
        0.022,
        0.001,
        { sides: 6 },
      ),
    );
  }
  const plates = [];
  for (let i = 0; i < 4; i++) {
    const px = 0.5 + i * 0.085;
    const s = 1 - Math.abs(i - 1.5) * 0.2;
    plates.push(
      horn(
        [
          [x(px), 1.56 - i * 0.025, -0.04],
          [x(px + 0.04), 1.56 + 0.14 * s - i * 0.03, -0.09],
          [x(px + 0.1), 1.6 + 0.2 * s - i * 0.04, -0.17],
        ],
        0.062 * s,
        0.002,
        { ridges: 5 },
      ),
    );
  }
  return {
    upper: {
      pivot: [x(0.55), 1.42, 0],
      meshes: [
        ["body", flesh(upper)],
        ["horn", plate(plates)],
      ],
    },
    fore: {
      pivot: [x(0.78), 0.95, -0.02],
      meshes: [
        ["body", flesh(fore, 0.021)],
        ["horn", plate(nails)],
      ],
    },
  };
}

function torso() {
  const half = [
    ball([0.2, 1.3, 0.17], [0.23, 0.16, 0.14], PALE),
    ball([0.26, 1.46, -0.1], [0.29, 0.23, 0.22], HIDE),
    seg([0.08, 1.66, -0.08], [0.46, 1.5, -0.04], 0.13, 0.15, HIDE),
    ball([0.1, 1.04, 0.2], [0.095, 0.07, 0.06], PALE),
    ball([0.1, 0.91, 0.19], [0.09, 0.065, 0.055], PALE),
    ball([0.2, 0.74, -0.02], [0.18, 0.17, 0.18], HIDE),
  ];
  return [
    seg([0, 0.74, -0.04], [0, 1.1, 0], 0.24, 0.27, HIDE),
    ball([0, 1.33, -0.02], [0.42, 0.32, 0.27], HIDE),
    ball([0, 1.58, -0.14], [0.3, 0.24, 0.22], HIDE),
    ball([0, 0.96, 0.08], [0.22, 0.24, 0.17], PALE),
    seg([0, 1.55, -0.02], [0, 1.64, 0.16], 0.18, 0.13, HIDE),
    seg([0, 1.42, 0.32], [0, 0.8, 0.29], 0.02, 0.018, undefined, {
      carve: true,
    }),
    ...half,
    ...mirrorX(half),
  ];
}

function backPlates() {
  const list = [];
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const y = 0.92 + t * 0.82;
    const z = -0.26 - Math.sin(t * 2.6) * 0.11 + Math.max(0, t - 0.8) * 0.4;
    const s = 0.6 + Math.sin(t * Math.PI) * 0.6;
    list.push(
      horn(
        [
          [0, y, z + 0.08],
          [0, y + 0.05 * s, z - 0.05 * s],
          [0, y + 0.13 * s, z - 0.1 * s],
        ],
        0.06 * s,
        0.002,
        { ridges: 3 },
      ),
    );
  }
  return list;
}

function head() {
  const half = [
    seg([0.02, 1.77, 0.3], [0.14, 1.74, 0.23], 0.05, 0.035, DARK),
    ball([0.11, 1.68, 0.26], [0.065, 0.05, 0.065], HIDE),
    ball([0.064, 1.722, 0.34], 0.034, undefined, { carve: true }),
    ball([0.028, 1.665, 0.405], 0.016, undefined, { carve: true }),
  ];
  const skull = [
    ball([0, 1.74, 0.17], [0.16, 0.14, 0.17], HIDE),
    ball([0, 1.67, 0.32], [0.085, 0.06, 0.08], HIDE),
    seg([-0.07, 1.55, 0.27], [0.07, 1.55, 0.27], 0.085, 0.085, PALE),
    ball([0, 1.54, 0.34], [0.11, 0.055, 0.075], PALE),
    seg([-0.08, 1.613, 0.38], [0.08, 1.613, 0.38], 0.022, 0.022, undefined, {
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
          [s * 0.11, 1.81, 0.19],
          [s * 0.27, 1.85, 0.17],
          [s * 0.35, 1.91, 0.25],
          [s * 0.32, 1.95, 0.37],
        ],
        0.062,
        0.003,
        { ridges: 9 },
      ),
    );
    teeth.push(
      horn(
        [
          [s * 0.085, 1.565, 0.37],
          [s * 0.11, 1.63, 0.43],
          [s * 0.1, 1.71, 0.44],
        ],
        0.026,
        0.001,
        { sides: 7 },
      ),
    );
    for (let i = 0; i < 3; i++) {
      teeth.push(
        horn(
          [
            [s * (0.012 + i * 0.022), 1.58, 0.39 - i * 0.008],
            [s * (0.012 + i * 0.022), 1.61, 0.393 - i * 0.008],
          ],
          0.01,
          0.002,
          { sides: 5 },
        ),
      );
    }
  }
  const eyes = [-0.064, 0.064].map((x) =>
    new THREE.SphereGeometry(0.022, 12, 10).translate(x, 1.722, 0.325),
  );
  return [
    ["head", flesh(skull, 0.015)],
    ["horn", plate(horns)],
    ["bone", solid(teeth, 0xcfbd92)],
    ["eye", solid(eyes)],
  ];
}

export function defineBrute() {
  const legL = leg(-1);
  const legR = leg(1);
  const armL = arm(-1);
  const armR = arm(1);
  return {
    body: {
      pivot: [0, 0.74, 0],
      meshes: [
        ["body", flesh(torso(), 0.028)],
        ["horn", plate(backPlates())],
      ],
    },
    head: { parent: "body", pivot: [0, 1.6, 0.1], meshes: head() },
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
