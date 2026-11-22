import { describe, it, expect, vi } from "vitest";
import { BaseBehavior } from "../../src/ai/BaseBehavior.js";

// BaseBehavior is abstract; use a minimal concrete subclass to exercise it.
class ConcreteBehavior extends BaseBehavior {
  constructor() {
    super("concrete");
  }
  execute() {
    return "executed";
  }
}

const OPEN_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1],
];

describe("BaseBehavior", () => {
  it("cannot be instantiated directly", () => {
    expect(() => new BaseBehavior("x")).toThrow(/abstract/);
  });

  it("subclass constructor sets name", () => {
    const b = new ConcreteBehavior();
    expect(b.name).toBe("concrete");
  });

  it("base execute() throws (must be overridden)", () => {
    // Calling BaseBehavior.prototype.execute directly (bypassing subclass override).
    expect(() =>
      BaseBehavior.prototype.execute.call(new ConcreteBehavior()),
    ).toThrow(/must be implemented/);
  });

  it("enter()/exit() default hooks are no-ops", () => {
    const b = new ConcreteBehavior();
    expect(() => b.enter({})).not.toThrow();
    expect(() => b.exit({})).not.toThrow();
  });

  it("_distance() delegates to Euclidean distance", () => {
    const b = new ConcreteBehavior();
    expect(b._distance(0, 0, 3, 4)).toBe(5);
  });

  it("_isPathClear() reflects line-of-sight through the map", () => {
    const b = new ConcreteBehavior();
    expect(b._isPathClear(1.5, 1.5, 6.5, 1.5, OPEN_MAP)).toBe(true);
  });

  describe("_moveTowards", () => {
    it("moves the entity toward the target and updates angle", () => {
      const b = new ConcreteBehavior();
      const entity = { x: 2, y: 2, angle: 0 };
      const moved = b._moveTowards(entity, 6, 2, 1, OPEN_MAP);
      expect(moved).toBe(true);
      expect(entity.x).toBeCloseTo(3);
      expect(entity.angle).toBeCloseTo(0);
    });

    it("returns true without moving when already at target", () => {
      const b = new ConcreteBehavior();
      const entity = { x: 2, y: 2, angle: 1 };
      const moved = b._moveTowards(entity, 2, 2, 1, OPEN_MAP);
      expect(moved).toBe(true);
      expect(entity.x).toBe(2);
      expect(entity.y).toBe(2);
    });

    it("returns false and does not move into a wall", () => {
      const b = new ConcreteBehavior();
      const entity = { x: 1.5, y: 1.5, angle: 0 };
      const moved = b._moveTowards(entity, -5, 1.5, 5, OPEN_MAP);
      expect(moved).toBe(false);
      expect(entity.x).toBe(1.5);
      expect(entity.y).toBe(1.5);
    });
  });

  describe("_navigateTowards", () => {
    it("moves directly when the path is clear", () => {
      const b = new ConcreteBehavior();
      const entity = { x: 2, y: 2, angle: 0 };
      const moved = b._navigateTowards(entity, 6, 2, 1, OPEN_MAP);
      expect(moved).toBe(true);
    });

    it("steers around an obstacle when the direct path is blocked", () => {
      const b = new ConcreteBehavior();
      // Wall directly to the east; entity should find an angled detour.
      const map = [
        [1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1],
        [1, 0, 1, 0, 1],
        [1, 0, 0, 0, 1],
        [1, 1, 1, 1, 1],
      ];
      const entity = { x: 1.5, y: 2, angle: 0 };
      const moved = b._navigateTowards(entity, 3.5, 2, 0.5, map);
      expect(moved).toBe(true);
    });

    it("returns false when boxed in on all steering angles", () => {
      const b = new ConcreteBehavior();
      const boxed = [
        [1, 1, 1],
        [1, 0, 1],
        [1, 1, 1],
      ];
      const entity = { x: 1.5, y: 1.5, angle: 0 };
      const moved = b._navigateTowards(entity, 10, 10, 1, boxed);
      expect(moved).toBe(false);
    });
  });

  describe("_randomWalkablePosition", () => {
    it("finds a walkable tile within the search band", () => {
      const b = new ConcreteBehavior();
      vi.spyOn(Math, "random").mockReturnValue(0);
      const pos = b._randomWalkablePosition(3, 2, OPEN_MAP, 1, 2, 5);
      expect(pos).not.toBeNull();
      vi.restoreAllMocks();
    });

    it("returns null when no walkable tile is found within attempts", () => {
      const b = new ConcreteBehavior();
      const allWalls = [
        [1, 1, 1],
        [1, 1, 1],
        [1, 1, 1],
      ];
      const pos = b._randomWalkablePosition(1, 1, allWalls, 1, 2, 5);
      expect(pos).toBeNull();
    });
  });
});
