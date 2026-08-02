import { describe, it, expect } from "vitest";
import {
  distance,
  clamp,
  lerp,
  isInBounds,
  isWalkable,
  spliceByIndices,
} from "../../src/utils/MathUtils.js";

describe("MathUtils.distance", () => {
  it("computes euclidean distance", () => {
    expect(distance(0, 0, 3, 4)).toBe(5);
  });

  it("returns 0 for identical points", () => {
    expect(distance(2, 2, 2, 2)).toBe(0);
  });

  it("handles negative coordinates", () => {
    expect(distance(-1, -1, 2, 3)).toBe(5);
  });
});

describe("MathUtils.clamp", () => {
  it("returns value when within range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("clamps to min when below range", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it("clamps to max when above range", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("handles min === max", () => {
    expect(clamp(5, 3, 3)).toBe(3);
  });

  it("is inclusive at boundaries", () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe("MathUtils.lerp", () => {
  it("returns a at t=0", () => {
    expect(lerp(0, 10, 0)).toBe(0);
  });

  it("returns b at t=1", () => {
    expect(lerp(0, 10, 1)).toBe(10);
  });

  it("interpolates midpoint", () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
  });

  it("extrapolates beyond [0,1]", () => {
    expect(lerp(0, 10, 2)).toBe(20);
  });
});

describe("MathUtils.isInBounds", () => {
  const map = [
    [0, 0, 0],
    [0, 1, 0],
  ];

  it("returns true for in-bounds tile", () => {
    expect(isInBounds(map, 1, 1)).toBe(true);
  });

  it("returns false for negative x", () => {
    expect(isInBounds(map, -1, 0)).toBe(false);
  });

  it("returns false for negative y", () => {
    expect(isInBounds(map, 0, -1)).toBe(false);
  });

  it("returns false for x past width", () => {
    expect(isInBounds(map, 3, 0)).toBe(false);
  });

  it("returns false for y past height", () => {
    expect(isInBounds(map, 0, 2)).toBe(false);
  });

  it("does not check tile content", () => {
    expect(isInBounds(map, 1, 1)).toBe(true); // this tile is a wall (1)
  });
});

describe("MathUtils.isWalkable", () => {
  const map = [
    [0, 1, 0],
    [1, 0, 1],
  ];

  it("returns true for floor tile in bounds", () => {
    expect(isWalkable(map, 0, 0)).toBe(true);
  });

  it("returns false for wall tile", () => {
    expect(isWalkable(map, 1, 0)).toBe(false);
  });

  it("returns false when out of bounds", () => {
    expect(isWalkable(map, 5, 5)).toBe(false);
    expect(isWalkable(map, -1, 0)).toBe(false);
  });
});

describe("MathUtils.spliceByIndices", () => {
  it("removes elements at given ascending indices", () => {
    const arr = ["a", "b", "c", "d", "e"];
    spliceByIndices(arr, [1, 3]);
    expect(arr).toEqual(["a", "c", "e"]);
  });

  it("removes a single index", () => {
    const arr = [1, 2, 3];
    spliceByIndices(arr, [0]);
    expect(arr).toEqual([2, 3]);
  });

  it("no-ops for empty indices", () => {
    const arr = [1, 2, 3];
    spliceByIndices(arr, []);
    expect(arr).toEqual([1, 2, 3]);
  });

  it("removes all elements when all indices given", () => {
    const arr = [1, 2, 3];
    spliceByIndices(arr, [0, 1, 2]);
    expect(arr).toEqual([]);
  });

  it("mutates the array in place rather than returning a new one", () => {
    const arr = [1, 2, 3];
    const result = spliceByIndices(arr, [0]);
    expect(result).toBeUndefined();
    expect(arr).toEqual([2, 3]);
  });
});
