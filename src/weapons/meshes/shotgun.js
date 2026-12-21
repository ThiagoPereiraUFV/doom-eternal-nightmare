/**
 * Pump-action 12-gauge with walnut furniture, proportioned from the
 * Remington 870 with an 18 in (457 mm) barrel.
 */
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { bore, pin, trigger, triggerGuard } from "./common.js";

export function buildShotgun(group, placement) {
  const m = gunMaterials();
  const k = new Kit({ tile: 110 });

  // Milled receiver with a rounded back.
  k.profile(
    [
      [0, -44],
      [205, -44],
      [205, 13],
      [188, 16],
      [36, 16],
      [0, 14, 0, -6],
    ],
    33,
    m.blued,
    { bevel: 7 },
  );
  // Ejection port with the bolt, and the loading gate underneath.
  k.box(2, 24, 82, m.bore, [16.2, -2, -122], { r: 1 });
  k.box(2.4, 16, 70, m.steel, [16.4, -1, -118], { r: 2 });
  k.box(22, 2.4, 100, m.bore, [0, -44, -135], { r: 1 });
  k.box(18, 2.2, 82, m.parkerized, [0, -44.8, -135], { r: 1 });
  pin(k, m.parkerized, 46, -30, 16.5);
  pin(k, m.parkerized, 128, -33, 16.5);

  // Barrel with sighting rib, bead and muzzle.
  k.tube(200, 662, 11.6, 9.4, m.blued);
  bore(k, m, 661, 9.5);
  k.box(7, 3, 455, m.blued, [0, 13.4, -431], { r: 0.8 });
  for (let f = 230; f < 650; f += 46) {
    k.box(4, 4, 7, m.blued, [0, 11.6, -f], { r: 0.8 });
  }
  k.add(new k.Sphere(2.6, 12, 8), m.brass, { at: [0, 17.4, -652] });
  // Magazine tube, end cap and barrel ring.
  k.rod(200, 575, 11.8, m.blued, { y: -27 });
  k.rod(575, 592, 13.4, m.parkerized, { y: -27 });
  k.tube(548, 566, 14.6, 11, m.parkerized, { y: -27 });
  k.box(10, 16, 18, m.parkerized, [0, -14, -557], { r: 2 });

  // Walnut pump forend with grip rings, riding the magazine tube.
  k.lathe(
    [
      [272, 14],
      [276, 24],
      [300, 25],
      [430, 23],
      [456, 20],
      [462, 14],
    ],
    m.walnut,
    { y: -27, segments: 28, squash: [1.05, 0.98] },
  );
  for (let f = 306; f <= 420; f += 14) {
    k.add(new k.Torus(24.4, 1.3, 6, 32), m.walnut, {
      at: [0, -27, -f],
      scale: [1.05, 0.98, 1],
    });
  }
  for (const x of [-12, 12]) {
    k.box(2.6, 5, 80, m.parkerized, [x, -34, -235], { r: 1 });
  }

  // One-piece stock: wrist, pistol grip, comb and butt.
  k.profile(
    [
      [4, 8],
      [-60, -6, -98, -4],
      [-330, -16],
      [-336, -138],
      [-312, -136],
      [-150, -88, -78, -78],
      [-52, -96, -36, -92],
      [-24, -68, 4, -43],
    ],
    38,
    m.walnut,
    { bevel: 14 },
  );
  k.profile(
    [
      [-329, -15],
      [-350, -20],
      [-356, -138],
      [-335, -139],
    ],
    40,
    m.rubber,
    { bevel: 6 },
  );
  k.box(39, 122, 3, m.bore, [0, -76.5, 332], { r: 1, rot: [0.047, 0, 0] });

  // Trigger plate and guard.
  k.box(24, 9, 96, m.parkerized, [0, -46, -52], { r: 2 });
  triggerGuard(k, m.parkerized, 14, 90, -48, 29, 12);
  trigger(k, m.blued, 56, -48);

  return k.build(group, placement);
}
