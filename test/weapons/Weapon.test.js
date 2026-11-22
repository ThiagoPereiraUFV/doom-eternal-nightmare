import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as THREE from "three";
import { Weapon } from "../../src/weapons/Weapon.js";
import { GameConfig } from "../../src/config/GameConfig.js";

function baseStats(overrides = {}) {
  return {
    damage: 20,
    magazineSize: 10,
    reserveAmmo: 40,
    fireRate: 200,
    spread: 0.05,
    reloadTime: 1000,
    maxDistance: 20,
    raycastStep: 0.1,
    ...overrides,
  };
}

class TestWeapon extends Weapon {
  constructor(stats = baseStats()) {
    super("TEST", stats);
  }
  fire() {
    return { success: true };
  }
}

function bigOpenMap(size = 20) {
  const map = [];
  for (let y = 0; y < size; y++) {
    map[y] = [];
    for (let x = 0; x < size; x++) {
      map[y][x] =
        x === 0 || y === 0 || x === size - 1 || y === size - 1 ? 1 : 0;
    }
  }
  return map;
}
const OPEN_MAP = bigOpenMap();

describe("Weapon (abstract base)", () => {
  it("cannot be instantiated directly", () => {
    expect(() => new Weapon("X", baseStats())).toThrow(/abstract/);
  });

  it("subclass constructor populates stats with sane defaults", () => {
    const w = new TestWeapon();
    expect(w.name).toBe("TEST");
    expect(w.currentMagazine).toBe(10);
    expect(w.penetration).toBe(1);
    expect(w.bulletSpeed).toBe(50);
    expect(w.fireType).toBe("semi");
    expect(w.isAutoFire).toBe(false);
  });

  it("derives isAutoFire from fireType='auto'", () => {
    const w = new TestWeapon(baseStats({ fireType: "auto" }));
    expect(w.isAutoFire).toBe(true);
  });

  it("derives fireType from legacy isAutoFire flag when fireType is absent", () => {
    const w = new TestWeapon(
      baseStats({ isAutoFire: true, fireType: undefined }),
    );
    expect(w.fireType).toBe("auto");
  });

  it("falls back to built-in defaults for maxDistance/raycastStep when omitted", () => {
    const stats = baseStats();
    delete stats.maxDistance;
    delete stats.raycastStep;
    const w = new TestWeapon(stats);
    expect(w.maxDistance).toBe(50);
    expect(w.raycastStep).toBe(0.1);
  });

  it("base fire() throws when called on the raw abstract prototype", () => {
    expect(() => Weapon.prototype.fire.call(new TestWeapon(), {})).toThrow(
      /must be implemented/,
    );
  });

  describe("buildModel", () => {
    it("adds a placeholder box mesh to the group", () => {
      const w = new TestWeapon();
      const group = new THREE.Group();
      const mat = { metal: new THREE.MeshStandardMaterial() };
      w.buildModel(group, mat);
      expect(group.children.length).toBe(1);
    });
  });

  describe("canFire / consumeAmmo / ammo", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(1_000_000);
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("can fire when loaded, not reloading, and off cooldown", () => {
      const w = new TestWeapon();
      w.lastFireTime = 0;
      expect(w.canFire()).toBe(true);
    });

    it("cannot fire with an empty magazine", () => {
      const w = new TestWeapon();
      w.currentMagazine = 0;
      expect(w.canFire()).toBe(false);
    });

    it("cannot fire while reloading", () => {
      const w = new TestWeapon();
      w.isReloading = true;
      expect(w.canFire()).toBe(false);
    });

    it("cannot fire before fireRate cooldown elapses", () => {
      const w = new TestWeapon();
      w.lastFireTime = Date.now();
      expect(w.canFire()).toBe(false);
      vi.advanceTimersByTime(w.fireRate);
      expect(w.canFire()).toBe(true);
    });

    it("consumeAmmo() decrements the magazine and floors at 0", () => {
      const w = new TestWeapon();
      w.consumeAmmo(3);
      expect(w.currentMagazine).toBe(7);
      w.consumeAmmo(999);
      expect(w.currentMagazine).toBe(0);
    });

    it("addAmmo() increases reserve ammo", () => {
      const w = new TestWeapon();
      w.addAmmo(20);
      expect(w.reserveAmmo).toBe(60);
    });
  });

  describe("reload lifecycle", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(1_000_000);
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("startReload() succeeds when magazine is not full and reserve ammo exists", () => {
      const w = new TestWeapon();
      w.currentMagazine = 3;
      expect(w.startReload()).toBe(true);
      expect(w.isReloading).toBe(true);
    });

    it("startReload() fails when magazine is already full", () => {
      const w = new TestWeapon();
      expect(w.startReload()).toBe(false);
    });

    it("startReload() fails with no reserve ammo", () => {
      const w = new TestWeapon();
      w.currentMagazine = 3;
      w.reserveAmmo = 0;
      expect(w.startReload()).toBe(false);
    });

    it("startReload() fails while already reloading", () => {
      const w = new TestWeapon();
      w.currentMagazine = 3;
      w.startReload();
      expect(w.startReload()).toBe(false);
    });

    it("updateReload() returns false before reloadTime elapses", () => {
      const w = new TestWeapon();
      w.currentMagazine = 3;
      w.startReload();
      expect(w.updateReload()).toBe(false);
    });

    it("updateReload() returns false when not reloading", () => {
      const w = new TestWeapon();
      expect(w.updateReload()).toBe(false);
    });

    it("updateReload() completes the reload once reloadTime elapses", () => {
      const w = new TestWeapon();
      w.currentMagazine = 2;
      w.startReload();
      vi.advanceTimersByTime(w.reloadTime);
      expect(w.updateReload()).toBe(true);
      expect(w.isReloading).toBe(false);
      expect(w.currentMagazine).toBe(w.magazineSize);
    });

    it("completeReload() only pulls as much ammo as available in reserve", () => {
      const w = new TestWeapon();
      w.currentMagazine = 0;
      w.reserveAmmo = 3; // less than magazineSize (10)
      w.completeReload();
      expect(w.currentMagazine).toBe(3);
      expect(w.reserveAmmo).toBe(0);
    });
  });

  describe("getStatus", () => {
    it("reports 0 reload progress when not reloading", () => {
      const w = new TestWeapon();
      expect(w.getStatus().reloadProgress).toBe(0);
    });

    it("reports partial reload progress mid-reload", () => {
      vi.useFakeTimers();
      vi.setSystemTime(1_000_000);
      const w = new TestWeapon();
      w.currentMagazine = 0;
      w.startReload();
      vi.advanceTimersByTime(w.reloadTime / 2);
      const status = w.getStatus();
      expect(status.reloadProgress).toBeGreaterThan(0);
      expect(status.reloadProgress).toBeLessThan(1);
      vi.useRealTimers();
    });
  });

  describe("_calcFalloffDamage", () => {
    it("returns full damage within the falloff range", () => {
      const w = new TestWeapon(
        baseStats({ falloffRange: 10, falloffMin: 0.3, damage: 100 }),
      );
      expect(w._calcFalloffDamage(5)).toBe(100);
    });

    it("reduces damage beyond the falloff range, bottoming at falloffMin * damage", () => {
      const w = new TestWeapon(
        baseStats({
          falloffRange: 10,
          falloffMin: 0.3,
          falloffScale: 1,
          damage: 100,
        }),
      );
      const far = w._calcFalloffDamage(1000);
      expect(far).toBeCloseTo(30);
    });

    it("interpolates damage between the range and the floor", () => {
      const w = new TestWeapon(
        baseStats({
          falloffRange: 10,
          falloffMin: 0.5,
          falloffScale: 1,
          damage: 100,
        }),
      );
      const mid = w._calcFalloffDamage(15);
      expect(mid).toBeGreaterThan(50);
      expect(mid).toBeLessThan(100);
    });
  });

  describe("_isEnemyWithinPitch", () => {
    it("is true when the shot height falls within the target's vertical span", () => {
      const w = new TestWeapon();
      const enemy = { targetHeight: 2, targetCenterHeight: 1 };
      expect(w._isEnemyWithinPitch(enemy, 5, 0)).toBe(true);
    });

    it("is false when pitched well above the target", () => {
      const w = new TestWeapon();
      const enemy = { targetHeight: 0.5, targetCenterHeight: 0.25 };
      expect(w._isEnemyWithinPitch(enemy, 5, Math.PI / 3)).toBe(false);
    });

    it("defaults target dimensions when unset on the enemy", () => {
      const w = new TestWeapon();
      expect(() => w._isEnemyWithinPitch({}, 5, 0)).not.toThrow();
    });
  });

  describe("_raycast", () => {
    it("returns a miss for an empty/invalid map", () => {
      const w = new TestWeapon();
      const result = w._raycast(1, 1, 0, [], []);
      expect(result.type).toBe("miss");
    });

    it("hits a wall before max distance", () => {
      const w = new TestWeapon(baseStats({ maxDistance: 20 }));
      const result = w._raycast(1.5, 1.5, 0, OPEN_MAP, []);
      expect(result.type).toBe("wall");
    });

    it("hits an enemy within hit radius and pitch window", () => {
      const w = new TestWeapon(baseStats({ maxDistance: 20 }));
      const enemy = {
        x: 5,
        y: 1.5,
        isDead: false,
        targetHeight: 2,
        targetCenterHeight: 1,
      };
      const result = w._raycast(1.5, 1.5, 0, OPEN_MAP, [enemy]);
      expect(result.type).toBe("enemy");
      expect(result.enemy).toBe(enemy);
    });

    it("skips dead enemies", () => {
      const w = new TestWeapon(baseStats({ maxDistance: 20 }));
      const enemy = {
        x: 5,
        y: 1.5,
        isDead: true,
        targetHeight: 2,
        targetCenterHeight: 1,
      };
      const result = w._raycast(1.5, 1.5, 0, OPEN_MAP, [enemy]);
      expect(result.type).toBe("wall"); // passes through to the far wall
    });

    it("treats marching off the edge of a borderless map as a wall hit", () => {
      const w = new TestWeapon(baseStats({ maxDistance: 20 }));
      const noBorderMap = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      const result = w._raycast(1.5, 1.5, 0, noBorderMap, []);
      expect(result.type).toBe("wall");
      expect(result.wallType).toBeUndefined();
    });

    it("returns a miss when maxDistance is exhausted before hitting anything", () => {
      const size = 60;
      const emptyMap = Array.from({ length: size }, (_, y) =>
        Array.from({ length: size }, (_, x) =>
          x === 0 || y === 0 || x === size - 1 || y === size - 1 ? 1 : 0,
        ),
      );
      const w = new TestWeapon(baseStats({ maxDistance: 2, raycastStep: 0.5 }));
      const result = w._raycast(30, 30, 0, emptyMap, []);
      expect(result).toEqual({ type: "miss", distance: 2 });
    });
  });

  describe("_penetratingRaycast", () => {
    it("returns a single miss entry for an empty/invalid map", () => {
      const w = new TestWeapon(baseStats({ penetration: 2 }));
      const result = w._penetratingRaycast(1, 1, 0, [], []);
      expect(result).toEqual([{ type: "miss", distance: w.maxDistance }]);
    });

    it("stops at the first wall when wallPenetrationCost is Infinity", () => {
      const w = new TestWeapon(baseStats({ penetration: 3 }));
      const result = w._penetratingRaycast(1.5, 1.5, 0, OPEN_MAP, []);
      expect(result).toHaveLength(1);
      expect(result[0].type).toBe("wall");
    });

    it("stops and records a wall hit when marching off a borderless map's edge", () => {
      const w = new TestWeapon(baseStats({ penetration: 3 }));
      const noBorderMap = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      const result = w._penetratingRaycast(1.5, 1.5, 0, noBorderMap, []);
      expect(result).toHaveLength(1);
      expect(result[0].type).toBe("wall");
      expect(result[0].wallType).toBeUndefined();
    });

    it("penetrates through multiple enemies up to the penetration budget", () => {
      const w = new TestWeapon(baseStats({ penetration: 2, maxDistance: 20 }));
      const e1 = {
        id: 1,
        x: 3,
        y: 1.5,
        isDead: false,
        targetHeight: 2,
        targetCenterHeight: 1,
      };
      const e2 = {
        id: 2,
        x: 6,
        y: 1.5,
        isDead: false,
        targetHeight: 2,
        targetCenterHeight: 1,
      };
      const result = w._penetratingRaycast(1.5, 1.5, 0, OPEN_MAP, [e1, e2]);
      const enemyHits = result.filter((h) => h.type === "enemy");
      expect(enemyHits).toHaveLength(2);
    });

    it("does not double-hit the same enemy id twice", () => {
      const w = new TestWeapon(baseStats({ penetration: 5, maxDistance: 20 }));
      const e1 = {
        id: 1,
        x: 3,
        y: 1.5,
        isDead: false,
        targetHeight: 2,
        targetCenterHeight: 1,
      };
      const result = w._penetratingRaycast(1.5, 1.5, 0, OPEN_MAP, [e1]);
      const enemyHits = result.filter((h) => h.type === "enemy");
      expect(enemyHits).toHaveLength(1);
    });

    it("penetrates a finite-cost wall when penetration budget allows", () => {
      const w = new TestWeapon(
        baseStats({ penetration: 5, wallPenetrationCost: 1, maxDistance: 20 }),
      );
      const wallThenOpen = [
        [1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1],
      ];
      const result = w._penetratingRaycast(1.5, 1.5, 0, wallThenOpen, []);
      // Should record the wall hit and keep marching afterward.
      expect(result.some((h) => h.type === "wall")).toBe(true);
    });

    it("returns a miss entry when nothing at all is hit", () => {
      const size = 40;
      const emptyMap = Array.from({ length: size }, (_, y) =>
        Array.from({ length: size }, (_, x) =>
          x === 0 || y === 0 || x === size - 1 || y === size - 1 ? 1 : 0,
        ),
      );
      const w = new TestWeapon(
        baseStats({ penetration: 1, maxDistance: 2, raycastStep: 0.5 }),
      );
      const result = w._penetratingRaycast(20, 20, 0, emptyMap, []);
      expect(result).toEqual([{ type: "miss", distance: w.maxDistance }]);
    });
  });

  describe("_getShotPitch", () => {
    it("reads pitch off the player", () => {
      const w = new TestWeapon();
      expect(w._getShotPitch({ pitch: 0.4 })).toBe(0.4);
    });

    it("defaults to 0 with no player", () => {
      const w = new TestWeapon();
      expect(w._getShotPitch(null)).toBe(0);
    });
  });
});
