/** Iron wall sconce with a burning brand. The wall is at z = 0, facing +Z. */

import * as THREE from "three";
import { Kit } from "../models/Kit.js";
import { pbr } from "../models/textures.js";

export function torchParts() {
  const iron = pbr("metal", 0x2c2a28, { metalness: 0.8, roughness: 0.7 });
  const wood = pbr("wood", 0x4a2c18);
  const wrap = pbr("canvas", 0x2a1d10);
  const flame = (color, opacity) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

  const k = new Kit({ tile: 0.12, unit: 1 });
  k.box(0.09, 0.2, 0.015, iron, [0, -0.06, 0.008], { r: 0.006 });
  for (const y of [0.02, -0.14]) {
    k.cyl([0, y, 0.01], [0, y, 0.025], 0.012, iron);
  }
  k.wire(
    [
      [0, -0.1, 0.01],
      [0, -0.11, 0.07],
      [0, -0.03, 0.11],
    ],
    0.011,
    iron,
  );
  k.add(new k.Torus(0.032, 0.008, 8, 20), iron, {
    at: [0, -0.02, 0.11],
    rot: [Math.PI / 2, 0, 0],
  });
  k.cyl([0, -0.17, 0.1], [0, 0.09, 0.115], 0.018, wood, 0.026);
  k.cyl([0, 0.07, 0.114], [0, 0.15, 0.118], 0.034, wrap, 0.042);
  const fire = [
    [flame(0xff5a10, 0.55), 0.05, 0.2],
    [flame(0xffa020, 0.7), 0.034, 0.14],
    [flame(0xfff0b0, 0.9), 0.018, 0.08],
  ];
  for (const [material, r, h] of fire) {
    const tongue = new THREE.LatheGeometry(
      [
        [0, 0],
        [r * 0.8, h * 0.12],
        [r, h * 0.3],
        [r * 0.55, h * 0.6],
        [0, h],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      10,
    );
    k.add(tongue, material, { at: [0, 0.14, 0.118] });
  }
  const template = k.build();
  return { create: () => template.clone() };
}
