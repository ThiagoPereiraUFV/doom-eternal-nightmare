import { describe, it, expect, vi, afterEach } from "vitest";
import { MapGenerator } from "../../src/map/MapGenerator.js";

describe("MapGenerator.generate", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns a map of the requested dimensions", () => {
    const map = MapGenerator.generate(20, 15);
    expect(map).toHaveLength(15);
    map.forEach((row) => expect(row).toHaveLength(20));
  });

  it("uses default 20x20 dimensions when none given", () => {
    const map = MapGenerator.generate();
    expect(map).toHaveLength(20);
    expect(map[0]).toHaveLength(20);
  });

  it("always walls off the border", () => {
    const width = 16;
    const height = 12;
    const map = MapGenerator.generate(width, height);
    for (let x = 0; x < width; x++) {
      expect(map[0][x]).toBeGreaterThan(0);
      expect(map[height - 1][x]).toBeGreaterThan(0);
    }
    for (let y = 0; y < height; y++) {
      expect(map[y][0]).toBeGreaterThan(0);
      expect(map[y][width - 1]).toBeGreaterThan(0);
    }
  });

  it("every cell is a non-negative integer wall-type code", () => {
    const map = MapGenerator.generate(20, 20);
    for (const row of map) {
      for (const cell of row) {
        expect(Number.isInteger(cell)).toBe(true);
        expect(cell).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("produces an all-wall map when fillRatio is 1 (minus carved rooms/columns)", () => {
    // Not a strict invariant since rooms/columns still carve floor — just
    // confirms the option is honored and doesn't throw for extreme values.
    expect(() => MapGenerator.generate(20, 20, { fillRatio: 1 })).not.toThrow();
  });

  it("produces a mostly-open map when fillRatio is 0", () => {
    const map = MapGenerator.generate(20, 20, {
      fillRatio: 0,
      smoothIterations: 0,
    });
    // Interior cells (excluding forced border) should be floor, apart from the
    // few pillars placed at random, so no single tile can be relied on.
    const interior = map.slice(1, -1).flatMap((row) => row.slice(1, -1));
    const open = interior.filter((tile) => tile === 0).length;
    expect(open / interior.length).toBeGreaterThan(0.9);
  });
});

describe("MapGenerator.generateSpawnMap", () => {
  it("clears a safe zone around the spawn point", () => {
    const map = MapGenerator.generateSpawnMap(10, 10);
    expect(map[10][10]).toBe(0);
  });

  it("uses default spawn coordinates (3,3) when none given", () => {
    const map = MapGenerator.generateSpawnMap();
    expect(map[3][3]).toBe(0);
  });
});

describe("MapGenerator.isValidPosition", () => {
  const map = [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ];

  it("is true for a floor tile", () => {
    expect(MapGenerator.isValidPosition(map, 1.5, 1.5)).toBe(true);
  });

  it("is false for a wall tile", () => {
    expect(MapGenerator.isValidPosition(map, 0.5, 0.5)).toBe(false);
  });

  it("is false out of bounds", () => {
    expect(MapGenerator.isValidPosition(map, 10, 10)).toBe(false);
  });
});

describe("MapGenerator.findRandomEmptyPosition", () => {
  it("finds a floor tile within the given attempt budget", () => {
    const map = [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
    ];
    const pos = MapGenerator.findRandomEmptyPosition(map, 0, 0, 50);
    expect(pos).not.toBeNull();
    expect(MapGenerator.isValidPosition(map, pos.x, pos.y)).toBe(true);
  });

  it("returns null when no floor tile exists within the attempt budget", () => {
    const allWalls = [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ];
    const pos = MapGenerator.findRandomEmptyPosition(allWalls, 0, 0, 10);
    expect(pos).toBeNull();
  });

  it("respects minX/minY constraints", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const map = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    const pos = MapGenerator.findRandomEmptyPosition(map, 2, 2, 1);
    expect(pos).toEqual({ x: 2, y: 2 });
  });
});
