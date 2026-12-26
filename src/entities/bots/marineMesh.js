/**
 * Allied marine: fatigues sculpted over a 1.78 m human frame, plate carrier,
 * pouches, helmet and goggles. Faces -Z and stands 1.28 units tall.
 */

import * as THREE from "three";
import { Kit } from "../../models/Kit.js";
import { sculpt, seg, ball } from "../../models/sculpt.js";
import { pbr } from "../../models/textures.js";
import { noise3 } from "../../models/noise.js";
import { buildPistol } from "../../weapons/meshes/pistol.js";
import { buildShotgun } from "../../weapons/meshes/shotgun.js";
import { buildSniper } from "../../weapons/meshes/sniper.js";

export function createMarineMaterials() {
  return {
    armor: pbr("canvas", 0x4d6338, { bump: 1.2 }),
    suit: pbr("fabric", 0xffffff, { vertexColors: true, bump: 0.9 }),
    visor: new THREE.MeshStandardMaterial({
      color: 0x0b2b28,
      roughness: 0.08,
      metalness: 0.7,
      emissive: new THREE.Color(0x00ddaa),
      emissiveIntensity: 0.35,
    }),
    detail: pbr("canvas", 0x2b2f22, { bump: 0.9 }),
  };
}

/** Disruptive-pattern camouflage in the allies' greens. */
function camouflage(color, [x, y, z]) {
  const a = noise3(x * 17, y * 13, z * 17);
  const b = noise3(x * 25 + 7, y * 21, z * 25);
  if (a > 0.18) {
    color.set(0x2f4223);
  } else if (b > 0.28) {
    color.set(0x7a7448);
  } else if (b < -0.35) {
    color.set(0x3d3322);
  }
}

const SUIT = 0x56663a;
const SKIN = 0xa9765a;
const cloth = (prims, cell = 0.011, paint = camouflage) =>
  sculpt(prims, {
    cell,
    blend: 0.025,
    bump: 0.0035,
    grain: 32,
    tile: 0.12,
    paint,
  });

let cache = null;

function geometries() {
  const leg = (s) => ({
    thigh: cloth([
      seg([s * 0.075, 0.66, 0], [s * 0.095, 0.38, -0.012], 0.072, 0.05, SUIT),
      // Cargo pocket.
      ball([s * 0.135, 0.5, 0], [0.032, 0.062, 0.042], SUIT, { blend: 0.01 }),
    ]),
    shin: cloth([
      seg([s * 0.095, 0.37, -0.012], [s * 0.1, 0.14, 0.01], 0.052, 0.04, SUIT),
      // Trousers bloused over the boot.
      ball([s * 0.1, 0.145, 0.008], [0.05, 0.032, 0.052], SUIT),
    ]),
  });

  const torso = cloth([
    seg([0, 0.66, 0], [0, 0.82, 0], 0.105, 0.1, SUIT),
    ball([0, 0.93, 0], [0.15, 0.13, 0.092], SUIT),
    seg([-0.15, 0.99, 0], [0.15, 0.99, 0], 0.06, 0.06, SUIT),
  ]);

  // Both arms reach forward to the weapon.
  const arm = (s, elbow, wrist) =>
    cloth(
      [
        seg([s * 0.17, 0.99, 0], elbow, 0.052, 0.038, SUIT),
        seg(elbow, wrist, 0.042, 0.027, SUIT),
      ],
      0.01,
    );
  const arms = [
    arm(1, [0.215, 0.83, 0.01], [0.1, 0.835, -0.14]),
    arm(-1, [-0.2, 0.83, -0.08], [-0.015, 0.84, -0.3]),
  ];

  const hand = (x, y, z) => [
    ball([x, y, z], [0.028, 0.034, 0.036], 0x222019),
    ...[0, 1, 2, 3].map((i) =>
      seg(
        [x + 0.022, y + 0.022 - i * 0.015, z - 0.008],
        [x - 0.022, y + 0.018 - i * 0.015, z - 0.035],
        0.009,
        0.008,
        0x222019,
        { blend: 0.007 },
      ),
    ),
  ];
  const hands = [
    cloth(hand(0.085, 0.825, -0.165), 0.006, null),
    cloth(hand(0.0, 0.84, -0.32), 0.006, null),
  ];

  const face = sculpt(
    [
      seg([0, 1.04, 0], [0, 1.1, -0.006], 0.04, 0.037, SKIN),
      ball([0, 1.15, -0.008], [0.064, 0.078, 0.072], SKIN),
      ball([0, 1.115, -0.038], [0.044, 0.036, 0.038], SKIN),
      seg([0, 1.158, -0.078], [0, 1.132, -0.088], 0.008, 0.011, SKIN, {
        blend: 0.01,
      }),
      ball([-0.066, 1.148, 0.004], [0.01, 0.022, 0.014], SKIN),
      ball([0.066, 1.148, 0.004], [0.01, 0.022, 0.014], SKIN),
    ],
    {
      cell: 0.006,
      blend: 0.015,
      tile: 0.08,
      // Stubble and a balaclava-shaded neck.
      paint: (c, [, y]) => {
        if (y < 1.12) {
          c.multiplyScalar(y < 1.075 ? 0.35 : 0.75);
        }
      },
    },
  );

  return { legs: [leg(-1), leg(1)], torso, arms, hands, face };
}

/** Plate carrier, belt, pouches, pads and helmet, merged per material. */
function gear(mat) {
  const k = new Kit({ tile: 0.09, unit: 1 });
  const { armor, detail, visor } = mat;

  // Front and back plates, cummerbund and shoulder straps.
  for (const z of [-0.093, 0.09]) {
    k.hull(
      [-1, 1].flatMap((s) => [
        [s * 0.11, 0.8, z],
        [s * 0.11, 0.95, z * 1.14],
        [s * 0.075, 1.01, z],
        [s * 0.11, 0.8, z * 0.7],
        [s * 0.11, 0.95, z * 0.7],
        [s * 0.075, 1.01, z * 0.62],
      ]),
      armor,
    );
  }
  for (const x of [-0.135, 0.135]) {
    k.box(0.045, 0.1, 0.17, armor, [x, 0.855, 0], { r: 0.015 });
  }
  for (const x of [-0.082, 0.082]) {
    k.wire(
      [
        [x, 0.99, -0.09],
        [x, 1.052, -0.02],
        [x, 1.045, 0.04],
        [x, 0.99, 0.088],
      ],
      0.016,
      armor,
    );
  }
  // Magazine pouches, admin pouch, radio and hydration pack.
  for (const x of [-0.064, 0, 0.064]) {
    k.box(0.055, 0.085, 0.036, detail, [x, 0.835, -0.119], { r: 0.008 });
    k.box(0.05, 0.018, 0.042, armor, [x, 0.875, -0.118], { r: 0.005 });
  }
  k.box(0.11, 0.05, 0.028, detail, [0, 0.93, -0.11], { r: 0.008 });
  k.box(0.04, 0.09, 0.035, detail, [-0.13, 0.93, -0.075], { r: 0.008 });
  k.cyl([-0.135, 0.97, -0.075], [-0.15, 1.13, -0.05], 0.004, detail);
  k.box(0.15, 0.19, 0.05, detail, [0, 0.89, 0.118], { r: 0.02 });
  // Battle belt and pouches.
  k.add(new k.Torus(0.103, 0.017, 8, 32), detail, {
    at: [0, 0.685, 0],
    rot: [Math.PI / 2, 0, 0],
    scale: [1.04, 0.93, 1.6],
  });
  for (const [x, z] of [
    [-0.12, -0.03],
    [0.12, -0.03],
    [-0.07, 0.1],
    [0.07, 0.1],
  ]) {
    k.box(0.052, 0.065, 0.04, armor, [x, 0.665, z], { r: 0.01 });
  }
  // Elbow pads and the green identification patch.
  k.box(0.05, 0.055, 0.03, detail, [0.228, 0.83, 0.04], { r: 0.012 });
  k.box(0.05, 0.055, 0.03, detail, [-0.228, 0.83, -0.07], { r: 0.012 });

  // High-cut helmet: shell, rails, mount and chin strap.
  const shell = new THREE.SphereGeometry(
    0.09,
    32,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.52,
  );
  k.add(shell, armor, { at: [0, 1.176, 0], scale: [1, 1.05, 1.12] });
  k.add(new k.Torus(0.09, 0.0055, 8, 40), detail, {
    at: [0, 1.171, 0],
    rot: [Math.PI / 2, 0, 0],
    scale: [1, 1.12, 1],
  });
  for (const x of [-0.088, 0.088]) {
    k.box(0.012, 0.022, 0.09, detail, [x, 1.19, 0.005], { r: 0.004 });
    k.box(0.022, 0.055, 0.045, detail, [x * 0.9, 1.145, 0.008], { r: 0.01 });
    k.wire(
      [
        [x * 0.86, 1.16, -0.02],
        [x * 0.66, 1.1, -0.05],
        [0, 1.076, -0.07],
      ],
      0.0045,
      detail,
    );
  }
  k.box(0.035, 0.03, 0.018, detail, [0, 1.228, -0.098], { r: 0.004 });
  // Goggles with a curved lens.
  const lens = new THREE.CylinderGeometry(
    0.078,
    0.078,
    0.032,
    24,
    1,
    true,
    Math.PI - 0.85,
    1.7,
  );
  k.add(lens, visor, { at: [0, 1.168, -0.008] });
  for (const y of [1.185, 1.151]) {
    k.wire(
      [-0.85, -0.45, 0, 0.45, 0.85].map((a) => [
        Math.sin(a) * 0.079,
        y,
        -0.008 - Math.cos(a) * 0.079,
      ]),
      0.0042,
      detail,
    );
  }
  return k.build();
}

function boots(mat) {
  const k = new Kit({ tile: 0.07, unit: 1 });
  k.cyl([0, 0.06, 0.01], [0, 0.145, 0.01], 0.043, mat.detail, 0.046);
  k.box(0.085, 0.062, 0.165, mat.detail, [0, 0.043, -0.022], { r: 0.028 });
  k.box(0.095, 0.022, 0.178, mat.detail, [0, 0.011, -0.022], { r: 0.008 });
  for (let i = 0; i < 4; i++) {
    k.box(0.05, 0.006, 0.008, mat.armor, [0, 0.077 + i * 0.015, -0.036], {
      r: 0.002,
      rot: [0.2, 0, 0],
    });
  }
  return k.build();
}

/** Held weapons, built once and cloned per marine. */
let guns = null;

function heldWeapons() {
  guns ??= {
    pistol: buildPistol(new THREE.Group(), {
      scale: 0.00095,
      at: [0.05, 0.882, -0.1],
    }),
    shotgun: buildShotgun(new THREE.Group(), {
      scale: 0.00075,
      at: [0.055, 0.88, -0.1],
    }),
    sniper: buildSniper(new THREE.Group(), {
      scale: 0.00075,
      at: [0.055, 0.88, -0.1],
    }),
  };
  return {
    pistol: guns.pistol.clone(),
    shotgun: guns.shotgun.clone(),
    sniper: guns.sniper.clone(),
  };
}

export function buildMarine(group, mat) {
  cache ??= geometries();
  const mesh = (geometry, material) => new THREE.Mesh(geometry, material);
  const joint = (parent, at) => {
    const g = new THREE.Group();
    g.position.set(...at);
    parent.add(g);
    return g;
  };
  /** Add a part authored in model space under a joint located at `pivot`. */
  const hang = (parent, object, pivot) => {
    object.position.set(-pivot[0], -pivot[1], -pivot[2]);
    parent.add(object);
  };

  const upper = joint(group, [0, 0, 0]);
  upper.add(mesh(cache.torso, mat.suit));
  cache.arms.forEach((g) => upper.add(mesh(g, mat.suit)));
  cache.hands.forEach((g) => upper.add(mesh(g, mat.suit)));
  upper.add(mesh(cache.face, mat.suit));
  upper.add(gear(mat));

  const legs = cache.legs.map((leg, i) => {
    const s = i ? 1 : -1;
    const hipAt = [s * 0.075, 0.66, 0];
    const kneeAt = [s * 0.095, 0.375, -0.012];
    const hip = joint(group, hipAt);
    hang(hip, mesh(leg.thigh, mat.suit), hipAt);
    const knee = joint(
      hip,
      kneeAt.map((v, n) => v - hipAt[n]),
    );
    hang(knee, mesh(leg.shin, mat.suit), kneeAt);
    const boot = boots(mat);
    boot.position.set(s * 0.1 - kneeAt[0], -kneeAt[1], -kneeAt[2]);
    knee.add(boot);
    const pad = new Kit({ tile: 0.07, unit: 1 });
    pad.box(0.075, 0.08, 0.032, mat.armor, [0, -0.008, -0.043], { r: 0.014 });
    knee.add(pad.build());
    return { hip, knee };
  });

  const weapons = heldWeapons();
  for (const [name, gun] of Object.entries(weapons)) {
    gun.visible = name === "pistol";
    upper.add(gun);
  }
  group.userData.weapons = weapons;

  group.userData.animate = (t) => {
    const swing = Math.sin(t * 6);
    legs.forEach(({ hip, knee }, i) => {
      const s = i ? -swing : swing;
      hip.rotation.x = s * 0.42;
      knee.rotation.x = -Math.max(0, -s) * 0.55;
    });
    upper.position.y = Math.abs(swing) * 0.012;
  };

  // Small beacon above the head so allies are easy to spot in dark areas. A
  // glowing mesh rather than a light, which would cost on every pixel.
  const indicator = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.035),
    new THREE.MeshBasicMaterial({ color: 0x00ff88 }),
  );
  indicator.position.set(0, 1.4, 0);
  group.add(indicator);
}
