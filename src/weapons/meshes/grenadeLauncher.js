/**
 * Six-shot 40 mm revolver grenade launcher, proportioned from the Milkor
 * M32: 300 mm barrel, about 800 mm long with the stock extended.
 */
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { bore, pin, trigger, triggerGuard } from "./common.js";

/** The top chamber lines up with the bore, so the drum axis sits below. */
const DRUM_Y = -42;
const CHAMBERS = 6;

export function buildGrenadeLauncher(group, placement) {
  const m = gunMaterials();
  const k = new Kit({ tile: 80 });

  // Fluted revolving drum.
  k.rod(100, 248, 62, m.parkerized, { y: DRUM_Y, segments: 40 });
  for (let i = 0; i < CHAMBERS; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / CHAMBERS;
    const flute = a + Math.PI / CHAMBERS;
    k.cyl(
      [Math.cos(flute) * 61, DRUM_Y + Math.sin(flute) * 61, -112],
      [Math.cos(flute) * 61, DRUM_Y + Math.sin(flute) * 61, -236],
      7,
      m.anodized,
    );
    const x = Math.cos(a) * 42;
    const y = DRUM_Y + Math.sin(a) * 42;
    k.tube(244, 252, 23, 20.4, m.anodized, { x, y });
    // Brass-cased round with a domed olive projectile.
    if (i) {
      k.lathe(
        [
          [240, 20],
          [250, 20],
          [258, 17],
          [264, 10],
          [266, 0],
        ],
        m.olive,
        { x, y },
      );
      k.tube(249, 251, 20.3, 18, m.brass, { x, y });
    }
  }
  k.rod(248, 262, 11, m.steel, { y: DRUM_Y });
  // Frame: rear breech block, lower spine and top strap.
  k.profile(
    [
      [40, -74],
      [98, -74],
      [98, 30],
      [62, 36],
      [40, 22],
    ],
    54,
    m.anodized,
    { bevel: 8 },
  );
  k.profile(
    [
      [96, 24],
      [268, 24],
      [268, 38],
      [96, 38],
    ],
    26,
    m.anodized,
    { bevel: 4 },
  );
  k.profile(
    [
      [250, -52],
      [276, -52],
      [276, 38],
      [250, 38],
    ],
    34,
    m.anodized,
    { bevel: 7 },
  );
  k.rail(52, 270, 36, m.anodized);
  pin(k, m.steel, 62, -10, 27, 6);
  pin(k, m.steel, 262, -14, 17, 5);

  // Rifled 40 mm barrel.
  k.tube(266, 566, 26, 20.4, m.parkerized, { segments: 32 });
  k.tube(548, 570, 28, 20.4, m.anodized, { segments: 32 });
  k.tube(276, 300, 29, 24, m.anodized);
  bore(k, m, 500, 20.6);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    k.cyl(
      [Math.cos(a) * 20, Math.sin(a) * 20, -510],
      [Math.cos(a + 0.5) * 20, Math.sin(a + 0.5) * 20, -566],
      0.9,
      m.blued,
    );
  }
  k.rail(300, 450, -24, m.anodized, { roll: Math.PI });
  // Vertical foregrip.
  k.box(26, 14, 52, m.polymer, [0, -36, -392], { r: 3 });
  k.post(
    [
      [0, 0],
      [0, 13],
      [6, 17],
      [20, 14],
      [34, 17],
      [48, 14],
      [62, 17],
      [86, 16],
      [90, 0],
    ],
    m.grip,
    [0, -42, -392],
  );

  // Reflex sight: hood, lens and dot.
  k.box(34, 12, 62, m.anodized, [0, 48, -130], { r: 3 });
  for (const x of [-16, 16]) {
    k.box(5, 36, 40, m.anodized, [x, 70, -132], { r: 2 });
  }
  k.box(37, 6, 40, m.anodized, [0, 90, -132], { r: 2.5 });
  k.box(27, 33, 1.5, m.lens, [0, 70, -146], { r: 0.5 });
  k.add(new k.Sphere(1.4, 8, 6), m.dot, { at: [0, 68, -145] });

  // Pistol grip and trigger.
  k.profile(
    [
      [36, -68],
      [92, -68],
      [86, -86],
      [66, -180],
      [60, -190, 44, -186],
      [24, -180],
      [22, -172, 26, -160],
      [42, -100, 30, -84],
    ],
    30,
    m.grip,
    { bevel: 9 },
  );
  triggerGuard(k, m.anodized, 88, 148, -72, 34, 12);
  trigger(k, m.steel, 108, -72);

  // Telescoping stock.
  k.rod(-190, 46, 14, m.anodized, { y: -6 });
  for (let f = -170; f < -40; f += 26) {
    k.tube(f, f + 7, 16, 13, m.parkerized, { y: -6 });
  }
  k.profile(
    [
      [-262, 26],
      [-150, 16],
      [-132, -14],
      [-204, -36],
      [-262, -108],
    ],
    36,
    m.polymer,
    { bevel: 10 },
  );
  k.profile(
    [
      [-260, 28],
      [-282, 26],
      [-282, -112],
      [-260, -110],
    ],
    40,
    m.rubber,
    { bevel: 6 },
  );

  return k.build(group, placement);
}
