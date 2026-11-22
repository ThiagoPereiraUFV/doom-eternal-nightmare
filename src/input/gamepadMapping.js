/**
 * Pure helpers for reading a W3C "standard" mapping gamepad. Kept free of
 * browser APIs so they can be unit-tested in Node.
 */

// Button indices of the standard mapping (Xbox labels; PlayStation in
// comments). https://w3c.github.io/gamepad/#remapping
export const STANDARD_BUTTONS = Object.freeze({
  a: 0, // Cross
  b: 1, // Circle
  x: 2, // Square
  y: 3, // Triangle
  lb: 4, // L1
  rb: 5, // R1
  lt: 6, // L2
  rt: 7, // R2
  back: 8, // Share / Select
  start: 9, // Options
  l3: 10,
  r3: 11,
  dpadUp: 12,
  dpadDown: 13,
  dpadLeft: 14,
  dpadRight: 15,
});

/**
 * Radial dead zone with rescaling: inputs within `deadzone` of centre read
 * as 0, and the remaining range is stretched back to 0..1 so there is no jump
 * at the edge. Direction is preserved; magnitude is capped at 1.
 * @returns {{ x: number, y: number }}
 */
export function applyRadialDeadzone(x, y, deadzone) {
  const magnitude = Math.hypot(x, y);
  if (magnitude <= deadzone) {
    return { x: 0, y: 0 };
  }
  const scaled = Math.min(1, (magnitude - deadzone) / (1 - deadzone));
  return { x: (x / magnitude) * scaled, y: (y / magnitude) * scaled };
}

/**
 * Names of buttons that are down now but were not down before.
 * @param {Record<string, boolean>} previous
 * @param {Record<string, boolean>} current
 * @returns {string[]}
 */
export function newlyPressed(previous, current) {
  return Object.keys(current).filter(
    (name) => current[name] && !previous[name],
  );
}
