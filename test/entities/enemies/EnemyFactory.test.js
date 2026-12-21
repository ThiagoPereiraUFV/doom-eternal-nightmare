import { describe, it, expect, beforeAll } from "vitest";
import { EnemyFactory } from "../../../src/entities/enemies/EnemyFactory.js";
import { GameConfig } from "../../../src/config/GameConfig.js";

describe("EnemyFactory", () => {
  beforeAll(async () => {
    await EnemyFactory.init();
  });

  it("init() registers all shipped enemy model types", () => {
    const types = EnemyFactory.getTypes();
    expect(types).toEqual(
      expect.arrayContaining(["demon", "zombie", "ghost", "brute"]),
    );
  });

  it("init() is idempotent", async () => {
    await expect(EnemyFactory.init()).resolves.toBeUndefined();
  });

  it("hasType() reflects registration", () => {
    expect(EnemyFactory.hasType("zombie")).toBe(true);
    expect(EnemyFactory.hasType("not-a-real-enemy")).toBe(false);
  });

  it("getConfig() returns the registered config for a type", () => {
    const config = EnemyFactory.getConfig("zombie");
    expect(config).toMatchObject({ type: "zombie" });
  });

  it("create() builds an enemy with stats sourced from its config", () => {
    const enemy = EnemyFactory.create("zombie", 3, 4);
    expect(enemy.type).toBe("zombie");
    expect(enemy.x).toBe(3);
    expect(enemy.y).toBe(4);
    expect(enemy.health).toBeGreaterThan(0);
  });

  it("create() is case-insensitive on the type name", () => {
    const enemy = EnemyFactory.create("ZOMBIE", 0, 0);
    expect(enemy.type).toBe("zombie");
  });

  it("create() defaults to the PATROL AI state", () => {
    const enemy = EnemyFactory.create("zombie", 0, 0);
    expect(enemy.currentState.toLowerCase()).toBe(
      GameConfig.ENEMY.AI_STATES.PATROL,
    );
  });

  it("create() honors an explicit initial state", () => {
    const enemy = EnemyFactory.create(
      "zombie",
      0,
      0,
      GameConfig.ENEMY.AI_STATES.CHASE,
    );
    expect(enemy.currentState.toLowerCase()).toBe(
      GameConfig.ENEMY.AI_STATES.CHASE,
    );
  });

  it("create() falls back to PATROL when given a bogus initial state name", () => {
    const enemy = EnemyFactory.create("zombie", 0, 0, "not-a-real-state");
    expect(enemy.currentState.toLowerCase()).toBe(
      GameConfig.ENEMY.AI_STATES.PATROL,
    );
  });

  it("create() throws for an unknown enemy type", () => {
    expect(() => EnemyFactory.create("not-a-real-enemy", 0, 0)).toThrow(
      /Unknown enemy type/,
    );
  });

  it("the overridden setState resolves string state names through the factory", () => {
    const enemy = EnemyFactory.create("zombie", 0, 0);
    enemy.setState(GameConfig.ENEMY.AI_STATES.SEARCH);
    expect(enemy.currentState.toLowerCase()).toBe(
      GameConfig.ENEMY.AI_STATES.SEARCH,
    );
  });

  it("the overridden setState ignores unknown string state names", () => {
    const enemy = EnemyFactory.create("zombie", 0, 0);
    const before = enemy.currentState;
    enemy.setState("not-a-real-state");
    expect(enemy.currentState).toBe(before);
  });

  it("the overridden setState still accepts direct state objects", () => {
    const enemy = EnemyFactory.create("zombie", 0, 0);
    const stateObj = { name: "custom", execute() {} };
    enemy.setState(stateObj);
    expect(enemy.currentState).toBe("custom");
  });

  it("builds a mesh for every registered enemy type via getMaterials()/createMesh()", async () => {
    const THREE = await import("three");
    for (const type of EnemyFactory.getTypes()) {
      const config = EnemyFactory.getConfig(type);
      const materials = config.getMaterials();
      const enemy = EnemyFactory.create(type, 0, 0);
      const group = new THREE.Group();
      expect(() => enemy.createMesh(group, materials)).not.toThrow();
      expect(group.children.length).toBeGreaterThan(0);
    }
  }, 30_000);

  it("animates every registered enemy type's mesh across a few time steps", async () => {
    const THREE = await import("three");
    for (const type of EnemyFactory.getTypes()) {
      const config = EnemyFactory.getConfig(type);
      const materials = config.getMaterials();
      // Force transparent bodies so any opacity-pulse branches run too.
      Object.values(materials).forEach((m) => {
        if (m && "transparent" in m) {
          m.transparent = true;
        }
      });
      const enemy = EnemyFactory.create(type, 0, 0);
      const group = new THREE.Group();
      enemy.createMesh(group, materials);
      expect(group.userData.animate).toBeTypeOf("function");
      for (const t of [0, 0.5, 1.2, 3.7]) {
        expect(() => group.userData.animate(t)).not.toThrow();
      }
    }
  }, 30_000);
});
