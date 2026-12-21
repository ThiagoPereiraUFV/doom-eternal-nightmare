/**
 * Zombie — a shambling, emaciated corpse in the remains of a work shirt and
 * trousers: exposed ribs, sunken face, one arm reaching. Faces +Z.
 */

import * as THREE from "three";
import { sculpt, seg, ball, horn, mirrorX } from "../../../models/sculpt.js";
import { noise3 } from "../../../models/noise.js";
import { solid } from "./rig.js";

const SKIN = 0x6c7660;
const ROT = 0x4d4a3a;
const BLOOD = 0x3a0f0b;
const SHIRT = 0x57606a;
const TROUSERS = 0x3b3429;

function stains(color, [x, y, z], amount = 0.3) {
  color.multiplyScalar(1 + noise3(x * 12, y * 12, z * 12) * 0.25);
  const blood = noise3(x * 8 + 3, y * 6, z * 8);
  if (blood > amount) {
    color.lerp(new THREE.Color(BLOOD), Math.min(1, (blood - amount) * 4));
  }
  // Grime rising from the ground.
  color.multiplyScalar(Math.min(1, 0.65 + y * 0.5));
}

const flesh = (prims, cell = 0.014) =>
  sculpt(prims, {
    cell,
    blend: 0.035,
    bump: 0.004,
    grain: 22,
    tile: 0.14,
    paint: (c, p) => stains(c, p, 0.35),
  });

const cloth = (prims, cell = 0.015) =>
  sculpt(prims, {
    cell,
    blend: 0.035,
    bump: 0.007,
    grain: 26,
    tile: 0.16,
    paint: (c, p) => stains(c, p, 0.4),
  });

/** Ragged hole used to tear fabric. */
const tear = (c, r) => ball(c, r, undefined, { carve: true });

const bones = (list) => solid(list, 0xc2b695);

function leg(side) {
  const x = (v) => v * side;
  const thigh = [
    seg([x(0.09), 0.58, 0], [x(0.11), 0.33, 0.02], 0.08, 0.055, TROUSERS),
    tear([x(0.13), 0.36, 0.08], side > 0 ? 0.04 : 0.001),
  ];
  const knee = [ball([x(0.11), 0.34, 0.012], 0.036, ROT)];
  const shin = [
    seg([x(0.11), 0.32, 0.015], [x(0.11), 0.12, 0], 0.05, 0.045, TROUSERS),
    tear([x(0.08), 0.1, 0.05], 0.035),
    tear([x(0.15), 0.12, -0.03], 0.03),
  ];
  const foot = [
    seg([x(0.11), 0.17, 0], [x(0.11), 0.05, -0.01], 0.028, 0.03, SKIN),
    ball([x(0.112), 0.035, 0.035], [0.052, 0.036, 0.1], ROT),
  ];
  for (let i = 0; i < 4; i++) {
    const fx = x(0.078 + i * 0.022);
    foot.push(
      seg([fx, 0.025, 0.11], [fx, 0.018, 0.16], 0.012, 0.01, SKIN, {
        blend: 0.01,
      }),
    );
  }
  return {
    thigh: {
      pivot: [x(0.09), 0.58, 0],
      meshes: [["cloth", cloth(thigh)]],
    },
    shin: {
      pivot: [x(0.11), 0.34, 0.02],
      meshes: [
        ["cloth", cloth(shin)],
        ["body", flesh([...knee, ...foot], 0.01)],
      ],
    },
  };
}

function arm(side) {
  const x = (v) => v * side;
  const sleeve = [
    seg([x(0.18), 0.94, 0], [x(0.23), 0.76, 0], 0.056, 0.044, SHIRT),
    tear([x(0.25), 0.74, 0.04], 0.035),
  ];
  const upper = [
    seg([x(0.2), 0.9, 0], [x(0.25), 0.69, 0], 0.033, 0.028, SKIN),
    ball([x(0.25), 0.69, -0.005], 0.031, ROT),
  ];
  const fore = [
    seg([x(0.25), 0.69, 0], [x(0.26), 0.47, 0.03], 0.033, 0.019, SKIN),
    ball([x(0.262), 0.43, 0.035], [0.026, 0.045, 0.018], SKIN),
  ];
  for (let i = 0; i < 4; i++) {
    const fx = x(0.242 + i * 0.015);
    const knuckle = [fx + x((i - 1.5) * 0.006), 0.37, 0.05];
    fore.push(
      seg([fx, 0.41, 0.036], knuckle, 0.0085, 0.0075, SKIN, { blend: 0.008 }),
      seg(knuckle, [knuckle[0], 0.33, 0.085], 0.0075, 0.005, ROT, {
        blend: 0.006,
      }),
    );
  }
  fore.push(
    seg([x(0.24), 0.45, 0.04], [x(0.215), 0.39, 0.075], 0.01, 0.007, SKIN, {
      blend: 0.008,
    }),
  );
  return {
    upper: {
      pivot: [x(0.18), 0.92, 0],
      meshes: [
        ["cloth", cloth(sleeve, 0.012)],
        ["body", flesh(upper, 0.01)],
      ],
    },
    fore: {
      pivot: [x(0.25), 0.69, 0],
      meshes: [["body", flesh(fore, 0.0075)]],
    },
  };
}

function torso() {
  const shirtHalf = [
    ball([0.085, 0.89, 0], [0.11, 0.1, 0.095], SHIRT),
    seg([0.02, 0.97, -0.02], [0.17, 0.93, -0.01], 0.045, 0.052, SHIRT),
  ];
  const shirt = [
    seg([0, 0.65, 0], [0, 0.9, 0], 0.1, 0.12, SHIRT),
    ...shirtHalf,
    ...mirrorX(shirtHalf),
    // The torn-open flank and ragged hem.
    tear([-0.08, 0.77, 0.12], [0.075, 0.1, 0.08]),
    tear([0, 1.02, 0.07], [0.055, 0.075, 0.075]),
    tear([0.1, 0.63, 0.08], 0.045),
    tear([-0.03, 0.62, -0.11], 0.04),
  ];
  const skin = [
    seg([0, 0.62, -0.01], [0, 0.92, 0], 0.075, 0.09, SKIN),
    ball([-0.07, 0.78, 0.035], [0.045, 0.085, 0.04], BLOOD),
    seg([0, 0.95, -0.01], [0, 1.08, 0.035], 0.042, 0.035, SKIN),
    seg([-0.03, 1.07, 0.04], [-0.012, 0.96, 0.075], 0.011, 0.009, ROT, {
      blend: 0.012,
    }),
    seg([0.03, 1.07, 0.04], [0.012, 0.96, 0.075], 0.011, 0.009, SKIN, {
      blend: 0.012,
    }),
  ];
  const pelvis = [
    ball([0, 0.6, -0.005], [0.14, 0.075, 0.095], TROUSERS),
    seg([-0.11, 0.645, 0], [0.11, 0.645, 0], 0.037, 0.037, 0x1f1812),
  ];
  const ribs = [0, 1, 2, 3].map((i) =>
    horn(
      [
        [-0.01, 0.84 - i * 0.033, 0.082],
        [-0.065, 0.832 - i * 0.033, 0.098],
        [-0.12, 0.81 - i * 0.033, 0.055],
      ],
      0.008,
      0.006,
      { sides: 6 },
    ),
  );
  return [
    ["cloth", cloth([...shirt])],
    ["cloth", cloth(pelvis, 0.012)],
    ["body", flesh(skin, 0.012)],
    ["horn", bones(ribs)],
  ];
}

function head() {
  const half = [
    ball([0.048, 1.135, 0.085], [0.034, 0.028, 0.03], SKIN),
    ball([0.078, 1.17, 0.03], [0.022, 0.033, 0.02], ROT),
    ball([0.034, 1.168, 0.122], [0.027, 0.022, 0.03], undefined, {
      carve: true,
    }),
    ball([0.072, 1.11, 0.095], [0.022, 0.026, 0.03], undefined, {
      carve: true,
    }),
  ];
  const skull = [
    ball([0, 1.185, 0.035], [0.08, 0.092, 0.095], SKIN),
    seg([-0.04, 1.197, 0.11], [0.04, 1.197, 0.11], 0.017, 0.017, SKIN, {
      blend: 0.02,
    }),
    seg([0, 1.16, 0.12], [0, 1.135, 0.137], 0.011, 0.014, ROT, {
      blend: 0.012,
    }),
    ball([0, 1.11, 0.085], [0.046, 0.032, 0.045], SKIN),
    // Slack jaw.
    seg([-0.038, 1.065, 0.07], [0, 1.048, 0.11], 0.018, 0.02, SKIN, {
      blend: 0.015,
    }),
    seg([0.038, 1.065, 0.07], [0, 1.048, 0.11], 0.018, 0.02, ROT, {
      blend: 0.015,
    }),
    ball([0, 1.082, 0.12], [0.032, 0.02, 0.04], undefined, { carve: true }),
    ...half,
    ...mirrorX(half),
  ];
  const teeth = [];
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.0095;
    const z = 0.122 - Math.abs(i) * 0.004;
    if (i !== 2) {
      teeth.push(
        horn(
          [
            [x, 1.102, z],
            [x, 1.086, z + 0.002],
          ],
          0.0045,
          0.003,
          { sides: 5 },
        ),
      );
    }
    if (i !== -1) {
      teeth.push(
        horn(
          [
            [x, 1.058, z - 0.006],
            [x, 1.072, z - 0.004],
          ],
          0.0042,
          0.0028,
          { sides: 5 },
        ),
      );
    }
  }
  const eyes = [-0.033, 0.033].map((x) =>
    new THREE.SphereGeometry(0.014, 12, 10).translate(x, 1.168, 0.107),
  );
  const scalp = [];
  for (let i = 0; i < 46; i++) {
    const a = (i * 2.4) % (Math.PI * 2);
    const up = 0.45 + ((i * 7) % 11) / 20;
    const x = Math.cos(a) * 0.08 * Math.sqrt(1 - up * up);
    const z = 0.03 + Math.sin(a) * 0.094 * Math.sqrt(1 - up * up);
    if (z > 0.09) {
      continue;
    }
    const y = 1.185 + up * 0.09;
    scalp.push(
      horn(
        [
          [x, y, z],
          [x * 1.35, y - 0.005, z - 0.015],
          [x * 1.45, y - 0.08 - (i % 5) * 0.012, z - 0.03],
        ],
        0.0032,
        0.0006,
        { sides: 4 },
      ),
    );
  }
  return [
    ["head", flesh(skull, 0.008)],
    ["bone", solid(teeth, 0xb5a477)],
    ["horn", solid(scalp, 0x171310)],
    ["eye", solid(eyes)],
  ];
}

export function defineZombie() {
  const legL = leg(-1);
  const legR = leg(1);
  const armL = arm(-1);
  const armR = arm(1);
  return {
    body: { pivot: [0, 0.6, 0], meshes: torso() },
    head: { parent: "body", pivot: [0, 1.04, 0.02], meshes: head() },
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
