/**
 * Plasma rifle — an original design: armoured upper shell, a glass
 * containment cell, magnetic coil stack and a split-prong emitter.
 */
import * as THREE from "three";
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { pbr } from "../../models/textures.js";
import { pin, trigger, triggerGuard } from "./common.js";

let energy = null;

function energyMaterials() {
  energy ??= {
    core: new THREE.MeshBasicMaterial({ color: 0xaef2ff }),
    glow: new THREE.MeshStandardMaterial({
      color: 0x0a3a55,
      emissive: 0x14b4ff,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x58c8ff,
      roughness: 0.05,
      metalness: 0.3,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    shell: pbr("paint", 0x55606c, { metalness: 0.6, roughness: 0.6 }),
    copper: pbr("metal", 0xb86a3c, { metalness: 0.95, roughness: 0.42 }),
    led: new THREE.MeshBasicMaterial({ color: 0x35ff9a }),
  };
  return energy;
}

export function buildPlasma(group, placement) {
  const m = gunMaterials();
  const e = energyMaterials();
  const k = new Kit({ tile: 80 });

  // Lower chassis and angular armour shell.
  k.profile(
    [
      [-40, -40],
      [200, -40],
      [230, -26],
      [230, -12],
      [-52, -12],
      [-52, -30],
    ],
    58,
    m.anodized,
    { bevel: 7 },
  );
  k.profile(
    [
      [-70, 8],
      [-46, 44],
      [96, 46],
      [128, 32],
      [214, 28],
      [236, 8],
      [236, 2],
      [-70, -12],
    ],
    62,
    e.shell,
    {
      bevel: 11,
      holes: [
        [
          [-10, 4],
          [96, 4],
          [86, 28],
          [-2, 28],
        ],
      ],
    },
  );
  // Containment cell seen through the shell window.
  k.rod(-18, 104, 6, e.core, { y: 16 });
  k.tube(-16, 102, 13, 11.6, e.glass, { y: 16 });
  for (const f of [-14, 22, 62, 98]) {
    k.tube(f - 4, f + 4, 15.5, 6, e.copper, { y: 16 });
  }
  // Vent slats and hardware.
  for (let f = 130; f < 210; f += 15) {
    k.box(66, 4, 6, m.bore, [0, 16, -f], { r: 1.5 });
  }
  for (const [f, y] of [
    [-34, 30],
    [112, 20],
    [-30, -26],
    [188, -26],
  ]) {
    pin(k, m.steel, f, y, 31, 4);
  }
  for (let i = 0; i < 4; i++) {
    k.box(2, 5, 9, i === 3 ? m.dot : e.led, [-31.5, -25, -(50 + i * 16)], {
      r: 0.6,
    });
  }
  // Coil stack around the accelerator.
  k.rod(228, 372, 12, m.blued);
  for (let f = 244; f <= 340; f += 24) {
    k.tube(f - 6, f + 6, 27, 15, e.copper);
    k.add(new k.Torus(20, 3, 8, 32), e.glow, { at: [0, 0, -(f + 12)] });
  }
  for (const x of [-27, 27]) {
    k.box(6, 9, 140, m.anodized, [x, -12, -300], { r: 2 });
    k.box(6, 9, 140, m.anodized, [x * 0.5, 26, -300], { r: 2 });
  }
  // Emitter: collar, three prongs and the hot core.
  k.tube(366, 392, 30, 13, e.shell);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const c = Math.cos(a);
    const s = Math.sin(a);
    k.cyl([c * 23, s * 23, -388], [c * 17, s * 17, -440], 6, m.anodized, 2.5);
  }
  k.add(new k.Sphere(8, 16, 12), e.core, { at: [0, 0, -396] });
  k.add(new k.Torus(12, 2.2, 8, 24), e.glow, { at: [0, 0, -392] });
  // Feed cables.
  for (const x of [-1, 1]) {
    k.wire(
      [
        [x * 26, -34, -20],
        [x * 40, -48, -110],
        [x * 38, -36, -190],
        [x * 24, -14, -240],
      ],
      5,
      m.rubber,
    );
  }
  // Holographic sight rail.
  k.rail(-30, 90, 45, m.anodized);
  k.box(22, 14, 8, m.anodized, [0, 57, 20], { r: 2 });
  // Grip, trigger, fore-grip and shoulder brace.
  k.profile(
    [
      [-14, -38],
      [34, -38],
      [12, -126],
      [6, -134, -8, -130],
      [-34, -122],
      [-28, -108],
    ],
    32,
    m.grip,
    { bevel: 9 },
  );
  triggerGuard(k, m.anodized, 30, 90, -40, 32, 13);
  trigger(k, m.steel, 52, -40);
  k.profile(
    [
      [128, -38],
      [196, -38],
      [184, -68],
      [138, -68],
    ],
    44,
    m.grip,
    { bevel: 11 },
  );
  k.profile(
    [
      [-68, 6],
      [-150, -2],
      [-162, -86],
      [-132, -86],
      [-118, -34],
      [-50, -28],
    ],
    40,
    e.shell,
    { bevel: 9 },
  );
  k.box(44, 96, 12, m.rubber, [0, -42, 164], { r: 4 });

  return k.build(group, placement);
}
