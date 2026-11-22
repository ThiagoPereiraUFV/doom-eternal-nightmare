import { describe, it, expect } from "vitest";
import {
  applyRadialDeadzone,
  newlyPressed,
} from "../../src/input/gamepadMapping.js";

describe("applyRadialDeadzone", () => {
  it("reads a stick inside the dead zone as centred", () => {
    expect(applyRadialDeadzone(0.1, -0.05, 0.15)).toEqual({ x: 0, y: 0 });
  });

  it("is radial: a small diagonal is still centred", () => {
    // Each axis alone is under 0.15, and so is the combined magnitude (0.141).
    expect(applyRadialDeadzone(0.1, 0.1, 0.15)).toEqual({ x: 0, y: 0 });
  });

  it("ramps from 0 at the dead zone edge to 1 at full tilt", () => {
    expect(applyRadialDeadzone(0.15, 0, 0.15).x).toBeCloseTo(0);
    expect(applyRadialDeadzone(0.575, 0, 0.15).x).toBeCloseTo(0.5);
    expect(applyRadialDeadzone(1, 0, 0.15).x).toBeCloseTo(1);
  });

  it("preserves direction and caps magnitude at 1", () => {
    const { x, y } = applyRadialDeadzone(1, 1, 0.15);
    expect(x).toBeCloseTo(Math.SQRT1_2);
    expect(y).toBeCloseTo(Math.SQRT1_2);
  });
});

describe("newlyPressed", () => {
  it("reports only buttons that went from up to down", () => {
    const previous = { a: true, b: false, x: false };
    const current = { a: true, b: true, x: false };
    expect(newlyPressed(previous, current)).toEqual(["b"]);
  });

  it("treats a missing previous state as all released", () => {
    expect(newlyPressed({}, { start: true, a: false })).toEqual(["start"]);
  });
});
