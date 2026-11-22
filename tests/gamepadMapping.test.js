import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyRadialDeadzone,
  newlyPressed,
} from "../src/input/gamepadMapping.js";

const close = (actual, expected) =>
  assert.ok(
    Math.abs(actual - expected) < 1e-9,
    `expected ${expected}, got ${actual}`,
  );

test("stick inside the dead zone reads as centred", () => {
  assert.deepEqual(applyRadialDeadzone(0.1, -0.05, 0.15), { x: 0, y: 0 });
});

test("dead zone is radial: a small diagonal is still centred", () => {
  // Each axis alone is under 0.15, but so is the combined magnitude (0.141).
  assert.deepEqual(applyRadialDeadzone(0.1, 0.1, 0.15), { x: 0, y: 0 });
});

test("output ramps from 0 at the dead zone edge to 1 at full tilt", () => {
  const edge = applyRadialDeadzone(0.15, 0, 0.15);
  close(edge.x, 0);
  const full = applyRadialDeadzone(1, 0, 0.15);
  close(full.x, 1);
  const half = applyRadialDeadzone(0.575, 0, 0.15);
  close(half.x, 0.5);
});

test("direction is preserved and magnitude capped at 1", () => {
  const { x, y } = applyRadialDeadzone(1, 1, 0.15);
  close(x, Math.SQRT1_2);
  close(y, Math.SQRT1_2);
});

test("newlyPressed reports only buttons that went from up to down", () => {
  const previous = { a: true, b: false, x: false };
  const current = { a: true, b: true, x: false };
  assert.deepEqual(newlyPressed(previous, current), ["b"]);
});

test("newlyPressed treats a missing previous state as all released", () => {
  assert.deepEqual(newlyPressed({}, { start: true, a: false }), ["start"]);
});
