/**
 * Full-size striker-fired 9 mm pistol, proportioned from the Glock 17:
 * 202 mm long, 186 mm slide 25.5 mm wide, 139 mm tall, 114 mm barrel.
 */
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { bore, pin, trigger, triggerGuard } from "./common.js";

export function buildPistol(group, placement) {
  const m = gunMaterials();
  const k = new Kit({ tile: 34 });

  // Slide, with the top corners chamfered.
  k.profile(
    [
      [0, -9],
      [186, -9],
      [186, 9],
      [181, 14],
      [2, 14],
      [0, 12],
    ],
    25.5,
    m.blued,
    { bevel: 3.6 },
  );
  // Rear cocking serrations on both flanks.
  for (let i = 0; i < 7; i++) {
    for (const x of [-12.6, 12.6]) {
      k.box(1.4, 17, 2.4, m.blued, [x, 2, -(9 + i * 4.6)], { r: 0.5 });
    }
  }
  // Ejection port showing the chamber hood; extractor behind it.
  k.box(17, 2, 40, m.bore, [3.5, 13.4, -112], { r: 0.8 });
  k.box(15, 2.2, 37, m.steel, [2.5, 13.7, -112], { r: 1 });
  k.box(1.6, 4, 17, m.steel, [12.6, 6, -84], { r: 0.6 });
  // Barrel and guide rod at the muzzle.
  k.tube(180, 188.5, 7.6, 4.6, m.steel);
  bore(k, m, 186.4, 4.7);
  k.rod(182, 186.6, 3.4, m.polymer, { y: -13 });
  // Sights with luminous dots.
  k.profile(
    [
      [170, 13.5],
      [181, 13.5],
      [178, 19],
      [172, 19],
    ],
    4,
    m.blued,
    { bevel: 0.6 },
  );
  for (const x of [-5.2, 5.2]) {
    k.box(5, 6, 9, m.blued, [x, 16.4, -10], { r: 0.6 });
    k.cyl([x, 17, -5.6], [x, 17, -5], 1.1, m.tritium);
  }
  k.box(15, 2.4, 9, m.blued, [0, 14, -10], { r: 0.6 });
  k.cyl([0, 17.2, -171.8], [0, 17.2, -171.2], 1.2, m.tritium);

  // Polymer frame and dust cover.
  k.profile(
    [
      [-5, -9],
      [183, -9],
      [182, -20],
      [176, -24],
      [112, -25],
      [62, -25],
      [50, -34],
      [8, -30],
      [-7, -18],
      [-12, -11],
    ],
    28,
    m.polymer,
    { bevel: 3 },
  );
  k.rail(122, 176, -24, m.polymer, { width: 21, roll: Math.PI });
  // Grip with a raked backstrap and front-strap finger rest.
  k.profile(
    [
      [52, -22],
      [56, -34, 51, -40],
      [45, -62],
      [46, -66, 42, -74],
      [33, -108],
      [32, -116],
      [-20, -112],
      [-10, -72, -6, -52],
      [-1, -34, -9, -14],
      [8, -12],
    ],
    30,
    m.polymer,
    { bevel: 5.5 },
  );
  // Stippled panels.
  for (const x of [-14.6, 14.6]) {
    k.profile(
      [
        [40, -44],
        [28, -102],
        [-10, -99],
        [0, -52],
        [4, -40],
      ],
      1.6,
      m.grip,
      { x, bevel: 0.6 },
    );
  }
  // Magazine floor plate.
  k.profile(
    [
      [36, -115],
      [34, -123],
      [-24, -119],
      [-22, -111],
    ],
    31,
    m.polymer,
    { bevel: 2.5 },
  );
  triggerGuard(k, m.polymer, 48, 100, -23, 29, 11);
  trigger(k, m.blued, 68, -24);
  // Controls and pins.
  k.box(2.2, 4.5, 22, m.blued, [-14.4, -13, -74], { r: 0.9 });
  k.box(2.2, 4, 15, m.blued, [-14.4, -17, -106], { r: 0.8 });
  k.cyl([-16.2, -38, -46], [-14, -38, -46], 4.2, m.polymer);
  pin(k, m.blued, 76, -18, 14, 2.2);
  pin(k, m.blued, 30, -20, 14, 2.2);

  return k.build(group, placement);
}
