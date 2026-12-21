/**
 * Roller-delayed 9 mm submachine gun, proportioned from the HK MP5A3:
 * 225 mm barrel, retractable stock, curved 30-round magazine.
 */
import { Kit } from "../../models/Kit.js";
import { gunMaterials } from "../../models/gunMaterials.js";
import { bore, pin, trigger, triggerGuard } from "./common.js";

export function buildSmg(group, placement) {
  const m = gunMaterials();
  const k = new Kit({ tile: 60 });

  // Pressed-steel receiver: rounded top over flat flanks.
  k.lathe(
    [
      [0, 0],
      [0, 19],
      [4, 21],
      [262, 21],
      [266, 19],
      [266, 0],
    ],
    m.blued,
    { y: 4, squash: [0.92, 1] },
  );
  k.profile(
    [
      [0, -24],
      [250, -24],
      [266, -12],
      [266, 4],
      [0, 4],
    ],
    36,
    m.blued,
    { bevel: 4 },
  );
  for (const x of [-18, 18]) {
    k.box(1.6, 4, 180, m.blued, [x, -4, -110], { r: 0.7 });
  }
  k.box(2, 16, 46, m.bore, [18.4, 6, -138], { r: 1 });
  k.box(2.4, 11, 38, m.steel, [18.6, 6, -134], { r: 2 });
  // Cocking tube, slot and handle.
  k.rod(140, 396, 13, m.blued, { y: 28 });
  k.box(2, 5, 100, m.bore, [-12.6, 28, -330], { r: 1 });
  k.cyl([-11, 28, -368], [-30, 32, -368], 4, m.blued);
  k.cyl([-30, 32, -368], [-37, 33, -368], 5.5, m.polymer);
  // Barrel with three-lug muzzle.
  k.rod(260, 432, 7.8, m.blued);
  k.tube(428, 446, 8.4, 4.6, m.steel);
  bore(k, m, 444.5, 4.7);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    k.box(5, 5, 8, m.steel, [Math.cos(a) * 9, Math.sin(a) * 9, -436], {
      r: 1,
      rot: [0, 0, a],
    });
  }
  // Ventilated forend.
  k.profile(
    [
      [262, -40],
      [368, -36],
      [386, -22],
      [386, 14],
      [262, 14],
    ],
    48,
    m.polymer,
    { bevel: 17 },
  );
  for (let f = 284; f < 370; f += 20) {
    for (const x of [-23.6, 23.6]) {
      k.box(2.2, 20, 7, m.bore, [x, -8, -f], { r: 1 });
    }
  }
  // Front sight ring and post.
  k.box(20, 16, 14, m.blued, [0, 44, -386], { r: 3 });
  k.add(new k.Torus(13, 3, 10, 24), m.blued, { at: [0, 63, -386] });
  k.cyl([0, 50, -386], [0, 63, -386], 1.8, m.blued);
  // Rotary drum rear sight.
  for (const x of [-10, 10]) {
    k.box(5, 20, 22, m.blued, [x, 32, -28], { r: 2 });
  }
  k.cyl([-8, 36, -28], [8, 36, -28], 10, m.parkerized);
  k.cyl([-9.5, 36, -28], [9.5, 36, -28], 3, m.steel);

  // Trigger housing and pistol grip.
  k.profile(
    [
      [0, -22],
      [118, -22],
      [112, -44],
      [70, -46],
      [60, -48],
      [42, -118],
      [36, -126, 24, -122],
      [6, -116],
      [4, -108, 8, -98],
      [14, -60, 0, -42],
    ],
    32,
    m.polymer,
    { bevel: 8 },
  );
  triggerGuard(k, m.polymer, 58, 116, -40, 28, 13);
  trigger(k, m.blued, 82, -40);
  pin(k, m.steel, 14, -16, 18);
  pin(k, m.steel, 244, -16, 18);
  k.profile(
    [
      [34, -30],
      [66, -36],
      [64, -41],
      [32, -37],
    ],
    2,
    m.parkerized,
    { x: -17, bevel: 0.6 },
  );
  // Magazine well and curved magazine.
  k.box(30, 26, 48, m.blued, [0, -32, -186], { r: 2 });
  k.profile(
    [
      [170, -42],
      [204, -42],
      [208, -126, 238, -194],
      [207, -208],
      [176, -140, 170, -42],
    ],
    21,
    m.parkerized,
    { bevel: 3 },
  );
  for (const x of [-10.6, 10.6]) {
    k.profile(
      [
        [184, -46],
        [190, -46],
        [194, -126, 224, -194],
        [218, -197],
        [188, -130, 184, -46],
      ],
      1.6,
      m.parkerized,
      { x, bevel: 0.6 },
    );
  }
  k.box(24, 9, 40, m.polymer, [0, -204, -222], { r: 2.5, rot: [-0.43, 0, 0] });

  // Retractable stock: twin struts and curved buttplate.
  for (const x of [-20, 20]) {
    k.rod(-160, 130, 4.6, m.parkerized, { x, y: -8 });
  }
  k.box(44, 30, 22, m.blued, [0, -2, 6], { r: 6 });
  k.profile(
    [
      [-156, 18],
      [-170, 18],
      [-190, -46, -174, -104],
      [-158, -104],
      [-170, -46, -156, 18],
    ],
    44,
    m.polymer,
    { bevel: 5 },
  );

  return k.build(group, placement);
}
