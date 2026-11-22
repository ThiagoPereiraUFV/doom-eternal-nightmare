import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Enemy } from "../../../src/entities/enemies/Enemy.js";
import { GameConfig } from "../../../src/config/GameConfig.js";

function makeConfig(overrides = {}) {
  return {
    health: 100,
    speed: 0.02,
    color: { r: 1, g: 1 },
    targetHeight: 1.2,
    ...overrides,
  };
}

describe("Enemy", () => {
  it("initializes stats from config and spawn position", () => {
    const e = new Enemy("zombie", 5, 6, makeConfig());
    expect(e.type).toBe("zombie");
    expect(e.x).toBe(5);
    expect(e.y).toBe(6);
    expect(e.spawnX).toBe(5);
    expect(e.spawnY).toBe(6);
    expect(e.health).toBe(100);
    expect(e.maxHealth).toBe(100);
    expect(e.isDead).toBe(false);
  });

  it("defaults targetCenterHeight to half of targetHeight", () => {
    const e = new Enemy("zombie", 0, 0, makeConfig({ targetHeight: 2 }));
    expect(e.targetCenterHeight).toBe(1);
  });

  it("honors an explicit targetCenterHeight override", () => {
    const e = new Enemy(
      "zombie",
      0,
      0,
      makeConfig({ targetCenterHeight: 0.3 }),
    );
    expect(e.targetCenterHeight).toBe(0.3);
  });

  it("assigns unique incrementing ids", () => {
    const e1 = new Enemy("zombie", 0, 0, makeConfig());
    const e2 = new Enemy("zombie", 0, 0, makeConfig());
    expect(e2.id).toBe(e1.id + 1);
  });

  describe("setState", () => {
    it("accepts a plain string state name", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      e.setState("patrol");
      expect(e.currentState).toBe("patrol");
      expect(e.stateObject).toBeNull();
    });

    it("accepts a state object and calls its enter() hook", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      const enter = vi.fn();
      const stateObj = { name: "chase", enter };
      e.setState(stateObj);
      expect(e.currentState).toBe("chase");
      expect(e.stateObject).toBe(stateObj);
      expect(enter).toHaveBeenCalledWith(e);
    });

    it("calls exit() on the previous state object before switching", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      const exit = vi.fn();
      e.setState({ name: "patrol", exit });
      e.setState({ name: "chase" });
      expect(exit).toHaveBeenCalledWith(e);
    });
  });

  describe("update", () => {
    it("delegates to the state object's execute()", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      const execute = vi.fn();
      e.setState({ name: "patrol", execute });
      const player = { x: 1, y: 1 };
      const map = [[0]];
      e.update(player, map, 0.016, []);
      expect(execute).toHaveBeenCalledWith(e, player, map, 0.016, []);
    });

    it("does nothing when the enemy is dead", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      const execute = vi.fn();
      e.setState({ name: "patrol", execute });
      e.isDead = true;
      e.update({}, [[0]], 0.016, []);
      expect(execute).not.toHaveBeenCalled();
    });

    it("does not throw when there is no state object", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      expect(() => e.update({}, [[0]], 0.016, [])).not.toThrow();
    });
  });

  describe("takeDamage", () => {
    it("reduces health without dying", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig({ health: 100 }));
      const em = { emit: vi.fn() };
      e.takeDamage(30, em);
      expect(e.health).toBe(70);
      expect(e.isDead).toBe(false);
      expect(em.emit).toHaveBeenCalledWith("enemyDamaged", {
        enemy: e,
        amount: 30,
      });
    });

    it("switches to CHASE state when damaged from another state", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig({ health: 100 }));
      e.currentState = GameConfig.ENEMY.AI_STATES.PATROL;
      e.takeDamage(10, { emit: vi.fn() });
      expect(e.currentState).toBe(GameConfig.ENEMY.AI_STATES.CHASE);
    });

    it("does not re-trigger setState when already chasing", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig({ health: 100 }));
      e.setState(GameConfig.ENEMY.AI_STATES.CHASE);
      const setStateSpy = vi.spyOn(e, "setState");
      e.takeDamage(10, { emit: vi.fn() });
      expect(setStateSpy).not.toHaveBeenCalled();
    });

    it("dies when health drops to or below 0 and emits enemyKilled", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig({ health: 10 }));
      const em = { emit: vi.fn() };
      e.takeDamage(50, em);
      expect(e.isDead).toBe(true);
      expect(e.health).toBe(0);
      expect(em.emit).toHaveBeenCalledWith("enemyKilled", e);
    });

    it("is a no-op once already dead", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig({ health: 10 }));
      const em = { emit: vi.fn() };
      e.takeDamage(50, em);
      em.emit.mockClear();
      e.takeDamage(50, em);
      expect(em.emit).not.toHaveBeenCalled();
    });

    it("works without an eventManager", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig({ health: 10 }));
      expect(() => e.takeDamage(50)).not.toThrow();
    });

    it("records last-known-player position and search target from source", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig({ health: 100 }));
      e.takeDamage(10, { emit: vi.fn() }, { x: 3, y: 4 });
      expect(e.lastKnownPlayerPosition).toEqual({ x: 3, y: 4 });
      expect(e.searchTarget).toEqual({ x: 3, y: 4 });
    });
  });

  it("getStatus() summarizes state", () => {
    const e = new Enemy("zombie", 1, 2, makeConfig({ health: 50 }));
    const status = e.getStatus();
    expect(status).toEqual({
      type: "zombie",
      health: 50,
      maxHealth: 50,
      state: null,
      isDead: false,
      position: { x: 1, y: 2 },
    });
  });

  describe("updateMesh", () => {
    it("is a no-op when there is no mesh", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      expect(() => e.updateMesh(0, 0, 0)).not.toThrow();
    });

    it("positions, billboards, and animates the mesh", () => {
      const e = new Enemy("zombie", 2, 3, makeConfig());
      const animate = vi.fn();
      e.mesh = {
        position: { set: vi.fn() },
        lookAt: vi.fn(),
        userData: { animate },
        traverse: vi.fn(),
      };
      e.updateMesh(5, 6, 1.5);
      expect(e.mesh.position.set).toHaveBeenCalledWith(2, 0, 3);
      expect(e.mesh.lookAt).toHaveBeenCalledWith(5, 0, 6);
      expect(animate).toHaveBeenCalledWith(1.5);
    });

    it("applies a decaying red hit-flash via traverse", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      e.triggerHitFlash();
      expect(e.hitFlashTimer).toBeCloseTo(0.25);

      const emissive = { setRGB: vi.fn() };
      const child = { isMesh: true, material: { emissive } };
      e.mesh = {
        position: { set: vi.fn() },
        lookAt: vi.fn(),
        userData: {},
        traverse: (fn) => fn(child),
      };
      e.updateMesh(0, 0, 0);
      expect(emissive.setRGB).toHaveBeenCalled();
      const [r, g, b] = emissive.setRGB.mock.calls[0];
      expect(r).toBeGreaterThan(0);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    it("clears the hit-flash once the timer runs out", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      e.hitFlashTimer = -0.01; // simulate having just crossed below 0
      const emissive = { setRGB: vi.fn() };
      const child = { isMesh: true, material: { emissive } };
      e.mesh = {
        position: { set: vi.fn() },
        lookAt: vi.fn(),
        userData: {},
        traverse: (fn) => fn(child),
      };
      e.updateMesh(0, 0, 0);
      expect(e.hitFlashTimer).toBe(0);
      expect(emissive.setRGB).toHaveBeenCalledWith(0, 0, 0);
    });

    it("skips traverse callback bodies for non-mesh or materialless children", () => {
      const e = new Enemy("zombie", 0, 0, makeConfig());
      e.triggerHitFlash();
      const notMesh = { isMesh: false };
      const noMaterial = { isMesh: true, material: null };
      e.mesh = {
        position: { set: vi.fn() },
        lookAt: vi.fn(),
        userData: {},
        traverse: (fn) => {
          fn(notMesh);
          fn(noMaterial);
        },
      };
      expect(() => e.updateMesh(0, 0, 0)).not.toThrow();
    });
  });
});
