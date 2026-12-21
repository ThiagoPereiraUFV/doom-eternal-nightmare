/**
 * 5.45 mm assault rifle, proportioned from the AK-74M: 943 mm long with a
 * 415 mm barrel and black polymer furniture.
 */
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { bore, pin, trigger, triggerGuard } from "./common.js";

/** Side outline of the curved 30-round magazine. */
const MAGAZINE = [
  [152, -28],
  [216, -28],
  [224, -110, 262, -188],
  [266, -198],
  [214, -222],
  [208, -214],
  [160, -130, 148, -40],
];

export function buildRifle(group, placement) {
  const m = gunMaterials();
  const k = new Kit({ tile: 70 });

  // Stamped receiver and rounded dust cover with stiffening ribs.
  k.profile(
    [
      [0, -34],
      [268, -34],
      [268, 6],
      [0, 6],
    ],
    32,
    m.blued,
    { bevel: 2.5 },
  );
  k.profile(
    [
      [4, 4],
      [196, 4],
      [196, 20],
      [188, 27],
      [40, 27],
      [8, 24, 4, 8],
    ],
    30,
    m.blued,
    { bevel: 9 },
  );
  for (let f = 30; f < 120; f += 18) {
    k.box(29, 2.2, 7, m.blued, [0, 26.4, -f], { r: 1 });
  }
  k.box(2, 13, 72, m.bore, [15.2, 9, -150], { r: 1 });
  k.box(2.4, 9, 60, m.steel, [15.4, 9, -148], { r: 2 });
  k.cyl([15, 9, -124], [28, 9, -124], 3.6, m.steel);
  // Selector lever and receiver pins.
  k.profile(
    [
      [20, -2],
      [120, -12],
      [130, -6],
      [118, -2],
      [28, 6],
    ],
    1.6,
    m.parkerized,
    { x: 17, bevel: 0.5 },
  );
  for (const [f, y] of [
    [38, -24],
    [96, -22],
    [118, -22],
    [236, -16],
    [252, -16],
  ]) {
    pin(k, m.parkerized, f, y, 16, 2.8);
  }
  // Rear sight block and leaf.
  k.profile(
    [
      [196, 4],
      [268, 4],
      [268, 22],
      [252, 34],
      [196, 27],
    ],
    24,
    m.parkerized,
    { bevel: 3 },
  );
  k.box(12, 4, 54, m.blued, [0, 35, -224], { r: 1, rot: [0.07, 0, 0] });
  for (const x of [-4.2, 4.2]) {
    k.box(4.6, 7, 4, m.blued, [x, 40, -201], { r: 0.8 });
  }

  // Ribbed polymer handguards.
  k.profile(
    [
      [272, -38],
      [398, -35],
      [430, -26],
      [436, -6],
      [272, -4],
    ],
    43,
    m.polymer,
    { bevel: 13 },
  );
  for (let f = 292; f < 405; f += 16) {
    for (const x of [-21.4, 21.4]) {
      k.box(2, 15, 6, m.polymer, [x, -20, -f], { r: 0.9 });
    }
  }
  k.lathe(
    [
      [272, 10],
      [276, 16],
      [420, 16],
      [426, 10],
    ],
    m.polymer,
    { y: 17 },
  );
  for (let f = 296; f < 405; f += 22) {
    k.box(33, 5, 9, m.bore, [0, 19, -f], { r: 1.5 });
  }
  k.tube(266, 276, 19, 8, m.parkerized, { y: 8 });
  k.tube(428, 440, 20, 8, m.parkerized, { y: -6 });
  // Gas tube, gas block, barrel and cleaning rod.
  k.rod(420, 462, 8.4, m.blued, { y: 18 });
  k.rod(268, 604, 8.6, m.blued);
  k.profile(
    [
      [452, -10],
      [492, -10],
      [492, 6],
      [470, 27],
      [452, 27],
    ],
    21,
    m.parkerized,
    { bevel: 3 },
  );
  k.rod(330, 590, 3, m.steel, { y: -17 });
  // Hooded front sight.
  k.tube(548, 586, 12, 8.4, m.parkerized);
  k.profile(
    [
      [550, 8],
      [584, 8],
      [574, 30],
      [558, 30],
    ],
    13,
    m.parkerized,
    { bevel: 2 },
  );
  k.cyl([0, 30, -566], [0, 45, -566], 2, m.blued);
  for (const x of [-8, 8]) {
    k.profile(
      [
        [558, 28],
        [575, 28],
        [572, 46],
        [561, 46],
      ],
      2.4,
      m.parkerized,
      { x, bevel: 0.7 },
    );
  }
  // Long two-chamber muzzle brake.
  k.lathe(
    [
      [590, 9],
      [592, 13],
      [606, 13],
      [608, 10.5],
      [612, 13],
      [668, 13],
      [672, 11],
      [672, 4.5],
    ],
    m.parkerized,
  );
  bore(k, m, 671, 4.6);
  for (const x of [-12, 12]) {
    k.box(2.5, 7, 17, m.bore, [x, 0, -632], { r: 1 });
    k.box(2.5, 9, 9, m.bore, [x, 2, -656], { r: 1 });
  }

  // Curved magazine with reinforcing ribs.
  k.profile(MAGAZINE, 26, m.polymer, { bevel: 4 });
  for (const x of [-13.2, 13.2]) {
    k.profile(
      [
        [176, -42],
        [186, -42],
        [194, -110, 232, -196],
        [224, -200],
        [184, -115, 176, -42],
      ],
      2.2,
      m.polymer,
      { x, bevel: 0.9 },
    );
    k.profile(
      [
        [196, -40],
        [204, -40],
        [210, -106, 248, -186],
        [241, -190],
        [204, -110, 196, -40],
      ],
      2.2,
      m.polymer,
      { x, bevel: 0.9 },
    );
  }
  // Pistol grip and trigger group.
  k.profile(
    [
      [30, -32],
      [66, -32],
      [44, -122],
      [40, -132, 26, -128],
      [4, -122],
      [2, -116, 6, -106],
    ],
    27,
    m.grip,
    { bevel: 8 },
  );
  triggerGuard(k, m.parkerized, 66, 148, -33, 30, 12);
  trigger(k, m.blued, 98, -34);
  k.box(14, 26, 5, m.parkerized, [0, -46, -150], { r: 1.4, rot: [0.25, 0, 0] });

  // Skeleton-cut polymer stock.
  k.profile(
    [
      [2, 6],
      [-250, -10],
      [-254, -128],
      [-226, -128],
      [-60, -48, -30, -36],
      [2, -34],
    ],
    34,
    m.polymer,
    { bevel: 10 },
  );
  for (const x of [-16.6, 16.6]) {
    k.profile(
      [
        [-70, -20],
        [-218, -34],
        [-222, -92],
      ],
      1.8,
      m.bore,
      { x, bevel: 0.6 },
    );
  }
  k.profile(
    [
      [-249, -9],
      [-266, -12],
      [-272, -128],
      [-252, -130],
    ],
    36,
    m.rubber,
    { bevel: 4 },
  );

  return k.build(group, placement);
}
