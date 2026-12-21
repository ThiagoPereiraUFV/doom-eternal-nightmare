/**
 * Bolt-action precision rifle, proportioned from the M24 (Remington 700
 * action, 610 mm heavy barrel, composite stock, fixed 10x scope, bipod).
 */
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { bore, pin, trigger, triggerGuard } from "./common.js";

/** Height of the optical axis above the bore. */
const SCOPE_Y = 83;

export function buildSniper(group, placement) {
  const m = gunMaterials();
  const k = new Kit({ tile: 80 });

  // Composite stock: forend, inletted action bed, grip, cheek and butt.
  k.profile(
    [
      [465, -4],
      [462, -28, 440, -36],
      [240, -48],
      [110, -56],
      [20, -62],
      [-2, -98, -30, -116],
      [-72, -112],
      [-62, -70, -110, -72],
      [-300, -128],
      [-348, -130],
      [-348, -12],
      [-250, -8],
      [-214, 14, -90, 10],
      [-52, -14, 0, -6],
    ],
    44,
    m.olive,
    { bevel: 15 },
  );
  k.profile(
    [
      [-346, -10],
      [-372, -14],
      [-374, -128],
      [-346, -132],
    ],
    44,
    m.rubber,
    { bevel: 7 },
  );
  // Action and bolt.
  k.rod(0, 222, 17.5, m.parkerized);
  k.tube(-22, 2, 12, 6, m.blued);
  k.rod(-34, -20, 8, m.steel);
  k.box(3, 16, 74, m.bore, [16.4, 4, -112], { r: 1.2 });
  k.rod(72, 150, 9, m.steel, { x: 10, y: 4 });
  k.wire(
    [
      [12, 2, -26],
      [28, -4, -24],
      [40, -26, -18],
    ],
    4.4,
    m.steel,
  );
  k.add(new k.Sphere(10, 16, 12), m.polymer, { at: [42, -30, -17] });
  // Heavy tapered barrel with crowned muzzle.
  k.lathe(
    [
      [214, 16],
      [252, 16],
      [262, 14],
      [826, 11.4],
      [830, 9.4],
      [830, 4.6],
    ],
    m.blued,
    { segments: 28 },
  );
  bore(k, m, 829, 4.8);
  // Trigger and internal box floor plate.
  k.box(24, 5, 100, m.blued, [0, -56, -88], { r: 1.5, rot: [-0.09, 0, 0] });
  triggerGuard(k, m.blued, 4, 66, -59, 26, 11);
  trigger(k, m.steel, 36, -58);
  pin(k, m.blued, 140, -30, 22, 4);
  pin(k, m.blued, 40, -36, 22, 4);

  // Scope rail and rings.
  k.rail(14, 196, 15, m.anodized, { width: 19 });
  for (const f of [44, 156]) {
    k.box(20, 46, 17, m.anodized, [0, 43, -f], { r: 2.5 });
    k.tube(f - 9, f + 9, 20.5, 15.2, m.anodized, { y: SCOPE_Y });
    pin(k, m.steel, f, 30, 11, 3);
  }
  // Main tube, flared eyepiece and objective bell: all hollow.
  k.tube(16, 214, 15, 13.4, m.anodized, { y: SCOPE_Y });
  k.lathe(
    [
      [-68, 18],
      [-66, 21.5],
      [-10, 21.5],
      [-6, 19],
      [22, 15],
      [22, 13.4],
      [-68, 18],
    ],
    m.anodized,
    { y: SCOPE_Y },
  );
  k.tube(-52, -30, 23, 20, m.rubber, { y: SCOPE_Y });
  k.lathe(
    [
      [206, 15],
      [240, 27],
      [298, 27],
      [300, 24],
      [240, 23],
      [206, 13.4],
      [206, 15],
    ],
    m.anodized,
    { y: SCOPE_Y },
  );
  k.lathe(
    [
      [-60, 0],
      [-59.5, 17.5],
    ],
    m.lens,
    { y: SCOPE_Y },
  );
  k.lathe(
    [
      [294, 0],
      [294.5, 23.5],
    ],
    m.lens,
    { y: SCOPE_Y },
  );
  // Elevation and windage turrets.
  k.cyl([0, SCOPE_Y + 12, -108], [0, SCOPE_Y + 32, -108], 11, m.anodized);
  k.cyl([0, SCOPE_Y + 32, -108], [0, SCOPE_Y + 36, -108], 12, m.parkerized);
  k.cyl([12, SCOPE_Y, -108], [31, SCOPE_Y, -108], 11, m.anodized);
  k.cyl([31, SCOPE_Y, -108], [35, SCOPE_Y, -108], 12, m.parkerized);

  // Folded bipod under the forend.
  k.box(32, 16, 34, m.anodized, [0, -48, -428], { r: 3 });
  for (const x of [-15, 15]) {
    k.cyl([x, -52, -428], [x, -58, -262], 5.5, m.anodized);
    k.cyl([x, -58, -262], [x, -61, -190], 3.8, m.steel);
    k.box(12, 9, 16, m.rubber, [x, -61, -184], { r: 3 });
    k.cyl([x * 1.5, -48, -418], [x * 1.3, -55, -330], 2, m.steel);
  }

  return k.build(group, placement);
}
