import { describe, it, expect } from "vitest";
import { RayCaster } from "../../src/map/RayCaster.js";
import { GameConfig } from "../../src/config/GameConfig.js";

// A 5x5 room bordered by walls (1), open floor (0) inside.
const ROOM = [
  [1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1],
];

describe("RayCaster.castRay", () => {
  it("hits the east wall when firing along +x from the room center", () => {
    const result = RayCaster.castRay(2, 2, 0, ROOM, 20);
    expect(result.hit).toBe(true);
    expect(result.distance).toBeGreaterThan(0);
    expect(result.distance).toBeLessThan(20);
  });

  it("returns a non-hit result gracefully for an empty/invalid map", () => {
    const result = RayCaster.castRay(2, 2, 0, [], 20);
    expect(result).toEqual({
      distance: 20,
      hit: false,
      wallType: 0,
      hitX: 2,
      hitY: 2,
      angle: 0,
      side: 0,
    });
  });

  it("returns a non-hit result for a null map", () => {
    const result = RayCaster.castRay(2, 2, 0, null, 20);
    expect(result.hit).toBe(false);
  });

  it("treats out-of-bounds as a hit with default wall type", () => {
    // Aim outward from a map edge so the ray immediately exits bounds.
    const tiny = [[0]];
    const result = RayCaster.castRay(0.5, 0.5, 0, tiny, 5);
    expect(result.hit).toBe(true);
    expect(result.wallType).toBe(1);
  });

  it("reports the specific wall type it hit", () => {
    const map = [
      [1, 1, 1],
      [1, 0, 3],
      [1, 1, 1],
    ];
    const result = RayCaster.castRay(1, 1.5, 0, map, 10);
    expect(result.hit).toBe(true);
    expect(result.wallType).toBe(3);
  });

  it("caps distance at maxDistance when nothing is hit", () => {
    // Large open map, no walls except the border far away.
    const size = 50;
    const map = Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) =>
        x === 0 || y === 0 || x === size - 1 || y === size - 1 ? 1 : 0,
      ),
    );
    const result = RayCaster.castRay(25, 25, 0, map, 5);
    // The march advances in 0.01 steps and stops once distance >= maxDistance,
    // so the final value can overshoot by up to one precision step.
    expect(result.distance).toBeLessThanOrEqual(5.01);
  });
});

describe("RayCaster.castRays", () => {
  it("casts RAY_COUNT rays with sequential rayIndex", () => {
    const player = { x: 2, y: 2, angle: 0 };
    const rays = RayCaster.castRays(player, ROOM);
    expect(rays).toHaveLength(GameConfig.RENDERING.RAY_COUNT);
    rays.forEach((ray, i) => expect(ray.rayIndex).toBe(i));
  });

  it("spreads rays across the configured field of view", () => {
    const player = { x: 2, y: 2, angle: 0 };
    const rays = RayCaster.castRays(player, ROOM);
    const first = rays[0].angle;
    const last = rays[rays.length - 1].angle;
    expect(last - first).toBeCloseTo(
      GameConfig.RENDERING.FOV -
        GameConfig.RENDERING.FOV / GameConfig.RENDERING.RAY_COUNT,
      5,
    );
  });
});

describe("RayCaster.hasLineOfSight", () => {
  it("is true when nothing obstructs the segment", () => {
    expect(RayCaster.hasLineOfSight(1.5, 1.5, 3.5, 1.5, ROOM)).toBe(true);
  });

  it("is false when a wall blocks the segment", () => {
    const map = [
      [1, 1, 1, 1, 1],
      [1, 0, 1, 0, 1],
      [1, 1, 1, 1, 1],
    ];
    expect(RayCaster.hasLineOfSight(1.5, 1.5, 3.5, 1.5, map)).toBe(false);
  });

  it("is false when destination is outside the map", () => {
    expect(RayCaster.hasLineOfSight(1.5, 1.5, 100, 100, ROOM)).toBe(false);
  });

  it("is false for a zero-length segment (steps=0 makes stepSize NaN)", () => {
    // Documents actual behavior: dist=0 -> steps=0 -> stepSize=0/0=NaN,
    // so the single sampled point is NaN and isInBounds() rejects it.
    expect(RayCaster.hasLineOfSight(1.5, 1.5, 1.5, 1.5, ROOM)).toBe(false);
  });
});

describe("RayCaster.getTextureCoordinate", () => {
  it("uses the fractional Y for vertical wall hits (side 0)", () => {
    const coord = RayCaster.getTextureCoordinate({
      side: 0,
      hitY: 3.25,
      hitX: 7.9,
    });
    expect(coord).toBeCloseTo(0.25);
  });

  it("uses the fractional X for horizontal wall hits (side 1)", () => {
    const coord = RayCaster.getTextureCoordinate({
      side: 1,
      hitY: 3.25,
      hitX: 7.9,
    });
    expect(coord).toBeCloseTo(0.9);
  });
});

describe("RayCaster.correctFishEye", () => {
  it("does not change distance when angles match", () => {
    expect(RayCaster.correctFishEye(10, 1, 1)).toBeCloseTo(10);
  });

  it("reduces distance as the angle delta grows", () => {
    const corrected = RayCaster.correctFishEye(10, Math.PI / 4, 0);
    expect(corrected).toBeCloseTo(10 * Math.cos(Math.PI / 4));
    expect(corrected).toBeLessThan(10);
  });
});

describe("RayCaster.calculateWallHeight", () => {
  it("returns full screen height at distance 0", () => {
    expect(RayCaster.calculateWallHeight(0, 600)).toBe(600);
  });

  it("scales inversely with distance", () => {
    const near = RayCaster.calculateWallHeight(1, 600);
    const far = RayCaster.calculateWallHeight(10, 600);
    expect(near).toBeGreaterThan(far);
  });
});
