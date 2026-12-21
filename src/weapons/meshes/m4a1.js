/**
 * M4A1 carbine: 368 mm barrel with a quick-detach suppressor, quad-rail
 * handguard, holographic sight, vertical grip and collapsible stock.
 */
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { bore, pin, trigger, triggerGuard } from "./common.js";

/** Height of the holographic reticle above the bore. */
export const M4_RETICLE_Y = 72;

export function buildM4a1(group, placement) {
  const m = gunMaterials();
  const k = new Kit({ tile: 70 });

  // Upper and lower receivers.
  k.profile(
    [
      [0, -14],
      [200, -14],
      [200, 24],
      [0, 24],
    ],
    30,
    m.anodized,
    { bevel: 8 },
  );
  k.profile(
    [
      [-4, -12],
      [198, -12],
      [198, -30],
      [176, -34],
      [172, -74],
      [112, -70],
      [106, -40],
      [52, -40],
      [42, -46],
      [4, -40],
      [-12, -20],
    ],
    28,
    m.anodized,
    { bevel: 3.5 },
  );
  // Flared magazine well.
  k.profile(
    [
      [112, -60],
      [176, -64],
      [175, -76],
      [110, -72],
    ],
    32,
    m.anodized,
    { bevel: 2 },
  );
  // Ejection port, dust cover, brass deflector and forward assist.
  k.box(2, 16, 64, m.bore, [14.6, 2, -112], { r: 1 });
  k.box(2.4, 11, 56, m.steel, [14.8, 2, -112], { r: 2 });
  k.box(3, 3, 72, m.parkerized, [15, -9, -112], { r: 1 });
  k.profile(
    [
      [58, -4],
      [74, -4],
      [70, 14],
    ],
    12,
    m.anodized,
    { x: 17, bevel: 2 },
  );
  k.cyl([13, 8, -40], [24, 10, -24], 7, m.anodized);
  k.cyl([23, 10, -25], [27, 11, -20], 8.4, m.parkerized);
  // Charging handle, controls and take-down pins.
  k.box(44, 6, 14, m.parkerized, [0, 19, 6], { r: 2 });
  k.box(3, 22, 9, m.parkerized, [-15.5, -8, -100], { r: 1.2 });
  k.cyl([13, -34, -96], [18, -34, -96], 5.5, m.parkerized);
  k.cyl([-17, -22, -46], [-14, -22, -46], 6, m.parkerized);
  k.box(3, 6, 22, m.parkerized, [-16, -22, -56], { r: 1.2 });
  pin(k, m.steel, 14, -18, 14);
  pin(k, m.steel, 184, -20, 14);
  k.rail(2, 196, 22, m.anodized);

  // Quad-rail handguard around barrel and gas tube.
  k.tube(200, 214, 27, 14, m.parkerized, { segments: 28 });
  k.tube(212, 428, 23, 18, m.anodized, { segments: 8 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    k.rail(214, 424, 21, m.anodized, { roll: a });
    for (let f = 236; f < 410; f += 34) {
      const d = a + Math.PI / 4;
      k.box(8, 8, 18, m.bore, [Math.cos(d) * 19, Math.sin(d) * 19, -f], {
        r: 3,
        rot: [0, 0, d],
      });
    }
  }
  k.tube(426, 436, 25, 12, m.parkerized);
  // Barrel, gas block with flip-up front sight.
  k.rod(200, 520, 9.6, m.blued);
  k.profile(
    [
      [444, -12],
      [470, -12],
      [470, 14],
      [444, 14],
    ],
    24,
    m.parkerized,
    { bevel: 4 },
  );
  k.profile(
    [
      [446, 12],
      [470, 12],
      [464, 34],
      [450, 34],
    ],
    14,
    m.anodized,
    { bevel: 2 },
  );
  // Suppressor with mount collar and end cap.
  k.tube(486, 508, 17, 10, m.parkerized, { segments: 16 });
  k.lathe(
    [
      [506, 12],
      [508, 19],
      [668, 19],
      [672, 17],
      [672, 4.5],
    ],
    m.blued,
    { segments: 32 },
  );
  for (const f of [516, 660]) {
    k.tube(f - 3, f + 3, 19.8, 18.5, m.parkerized, { segments: 32 });
  }
  bore(k, m, 671, 4.8);

  // Holographic sight: base, hood frame, lens and reticle.
  k.box(40, 15, 96, m.anodized, [0, 38, -92], { r: 3 });
  k.box(8, 12, 20, m.parkerized, [-23, 36, -82], { r: 2 });
  for (const x of [-21, 21]) {
    k.box(6, 46, 44, m.anodized, [x, 66, -112], { r: 2.5 });
  }
  k.box(48, 7, 46, m.anodized, [0, 91, -112], { r: 3 });
  k.box(36, 41, 1.2, m.lens, [0, 66, -122], { r: 0.4 });
  k.add(new k.Torus(9, 0.55, 6, 32), m.dot, {
    at: [0, M4_RETICLE_Y, -121],
  });
  k.add(new k.Sphere(1.1, 8, 6), m.dot, { at: [0, M4_RETICLE_Y, -121] });
  for (const x of [-12, 12]) {
    k.cyl([x, 41, -42], [x, 41, -40], 4, m.rubber);
  }
  // Folded rear sight.
  k.box(22, 10, 24, m.anodized, [0, 34, -14], { r: 2 });

  // 30-round STANAG magazine.
  k.profile(
    [
      [115, -64],
      [172, -68],
      [178, -150, 208, -222],
      [152, -240],
      [122, -170, 115, -64],
    ],
    23,
    m.parkerized,
    { bevel: 3 },
  );
  for (const x of [-11.6, 11.6]) {
    for (const off of [0, 16]) {
      k.profile(
        [
          [128 + off, -80],
          [134 + off, -80],
          [140 + off, -150, 164 + off, -214],
          [158 + off, -217],
          [133 + off, -154, 128 + off, -80],
        ],
        1.8,
        m.parkerized,
        { x, bevel: 0.7 },
      );
    }
  }
  k.box(26, 8, 62, m.polymer, [0, -234, -180], { r: 2.5, rot: [-0.3, 0, 0] });

  // Pistol grip, trigger and guard.
  k.profile(
    [
      [16, -38],
      [56, -38],
      [48, -58],
      [52, -66, 42, -76],
      [26, -130],
      [-12, -122],
      [-4, -96, 4, -80],
      [14, -58, 2, -42],
    ],
    28,
    m.grip,
    { bevel: 8 },
  );
  triggerGuard(k, m.anodized, 52, 112, -37, 32, 11);
  trigger(k, m.steel, 70, -38);

  // Vertical foregrip on the lower rail.
  k.box(24, 9, 48, m.polymer, [0, -31, -330], { r: 2.5 });
  k.cyl([0, -34, -330], [0, -118, -330], 15, m.polymer, 16.5);
  for (let y = -54; y > -108; y -= 13) {
    k.add(new k.Torus(15.6, 1.6, 6, 24), m.grip, {
      at: [0, y, -330],
      rot: [Math.PI / 2, 0, 0],
    });
  }

  // Buffer tube, castle nut and collapsible stock.
  k.rod(-190, 4, 14.5, m.anodized, { y: 2 });
  k.tube(-20, -4, 19, 14, m.parkerized, { segments: 12, y: 2 });
  k.profile(
    [
      [-92, 20],
      [-232, 20],
      [-236, -108],
      [-204, -108],
      [-160, -34],
      [-92, -20],
    ],
    38,
    m.polymer,
    { bevel: 9 },
  );
  for (const x of [-18.6, 18.6]) {
    k.profile(
      [
        [-152, -14],
        [-216, -16],
        [-218, -76],
        [-192, -76],
      ],
      1.8,
      m.bore,
      { x, bevel: 0.6 },
    );
  }
  k.profile(
    [
      [-230, 22],
      [-250, 20],
      [-254, -110],
      [-234, -112],
    ],
    42,
    m.rubber,
    { bevel: 5 },
  );
  k.box(10, 8, 50, m.parkerized, [0, -26, 112], { r: 2 });

  return k.build(group, placement);
}
