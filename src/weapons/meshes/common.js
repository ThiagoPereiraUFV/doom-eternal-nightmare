/** Details shared by several firearms. All dimensions in millimetres. */

/** Dark disc that reads as the hole of a muzzle. */
export function bore(k, m, f, radius, y = 0) {
  k.lathe(
    [
      [f, 0],
      [f + 0.4, radius],
    ],
    m.bore,
    { y },
  );
}

/** Curved trigger hanging below a pivot at (f, y). */
export function trigger(k, material, f, y) {
  k.profile(
    [
      [f - 4, y],
      [f + 5, y],
      [f + 1, y - 9, f + 3, y - 19],
      [f - 3, y - 18],
      [f - 2, y - 9, f - 4, y],
    ],
    6,
    material,
  );
}

/** Loop protecting the trigger; `f0`..`f1` long, hanging from height `y`. */
export function triggerGuard(k, material, f0, f1, y, depth = 26, width = 10) {
  k.profile(
    [
      [f0, y],
      [f1, y],
      [f1, y - depth, f1 - 10, y - depth],
      [f0 + 6, y - depth],
      [f0, y - depth, f0, y - depth + 8],
    ],
    width,
    material,
    {
      bevel: 1.2,
      holes: [
        [
          [f0 + 3.5, y - 2],
          [f1 - 4, y - 2],
          [f1 - 5, y - depth + 4, f1 - 11, y - depth + 4],
          [f0 + 6, y - depth + 4],
          [f0 + 3.5, y - depth + 4, f0 + 3.5, y - depth + 9],
        ],
      ],
    },
  );
}

/** Cross pin or screw head visible on both flanks. */
export function pin(k, material, f, y, halfWidth, radius = 3.2) {
  k.cyl([-halfWidth - 0.8, y, -f], [halfWidth + 0.8, y, -f], radius, material);
}
