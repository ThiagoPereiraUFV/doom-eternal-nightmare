import { describe, it, expect, beforeEach } from "vitest";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../src/registry/EntityRegistry.js";

// EntityRegistry is a static/global registry; reset it between tests so
// cases don't leak into one another.
function resetRegistry() {
  EntityRegistry._registry = new Map();
}

class FakeEntityClass {}

describe("EntityRegistry", () => {
  beforeEach(() => {
    resetRegistry();
  });

  it("exposes the expected category constants", () => {
    expect(ENTITY_CATEGORIES).toEqual({
      ENEMY: "enemy",
      WEAPON: "weapon",
      BOT: "bot",
      PLAYER: "player",
      PARTICLE: "particle",
      MAP: "map",
      VEHICLE: "vehicle",
    });
  });

  it("category constants are frozen", () => {
    expect(Object.isFrozen(ENTITY_CATEGORIES)).toBe(true);
  });

  it("registers and retrieves a config/class pair", () => {
    const config = { type: "Zombie", health: 80 };
    EntityRegistry.register(ENTITY_CATEGORIES.ENEMY, config, FakeEntityClass);

    expect(EntityRegistry.getConfig(ENTITY_CATEGORIES.ENEMY, "zombie")).toBe(
      config,
    );
    expect(EntityRegistry.getClass(ENTITY_CATEGORIES.ENEMY, "zombie")).toBe(
      FakeEntityClass,
    );
  });

  it("normalizes type keys to lowercase", () => {
    EntityRegistry.register(
      ENTITY_CATEGORIES.WEAPON,
      { type: "PISTOL" },
      FakeEntityClass,
    );
    expect(EntityRegistry.hasType(ENTITY_CATEGORIES.WEAPON, "pistol")).toBe(
      true,
    );
    expect(EntityRegistry.hasType(ENTITY_CATEGORIES.WEAPON, "PiStOl")).toBe(
      true,
    );
  });

  it("throws when config.type is missing", () => {
    expect(() =>
      EntityRegistry.register(ENTITY_CATEGORIES.ENEMY, {}, FakeEntityClass),
    ).toThrow(/config.type is required/);
  });

  it("getTypes() returns an empty array for an unregistered category", () => {
    expect(EntityRegistry.getTypes("nonexistent")).toEqual([]);
  });

  it("getConfig()/getClass() return null for unknown type", () => {
    expect(
      EntityRegistry.getConfig(ENTITY_CATEGORIES.ENEMY, "ghost"),
    ).toBeNull();
    expect(
      EntityRegistry.getClass(ENTITY_CATEGORIES.ENEMY, "ghost"),
    ).toBeNull();
  });

  it("hasType() returns false for unregistered category", () => {
    expect(EntityRegistry.hasType("nonexistent", "foo")).toBe(false);
  });

  it("getAll() returns empty array for unregistered category", () => {
    expect(EntityRegistry.getAll("nonexistent")).toEqual([]);
  });

  it("getAll() returns all entries with type/config/EntityClass", () => {
    const demonConfig = { type: "demon" };
    const zombieConfig = { type: "zombie" };
    EntityRegistry.register(
      ENTITY_CATEGORIES.ENEMY,
      demonConfig,
      FakeEntityClass,
    );
    EntityRegistry.register(
      ENTITY_CATEGORIES.ENEMY,
      zombieConfig,
      FakeEntityClass,
    );

    const all = EntityRegistry.getAll(ENTITY_CATEGORIES.ENEMY);
    expect(all).toHaveLength(2);
    expect(all.map((e) => e.type).sort()).toEqual(["demon", "zombie"]);
    expect(all[0].config).toBeDefined();
    expect(all[0].EntityClass).toBe(FakeEntityClass);
  });

  it("getTypes() lists registered types for a category", () => {
    EntityRegistry.register(
      ENTITY_CATEGORIES.BOT,
      { type: "a" },
      FakeEntityClass,
    );
    EntityRegistry.register(
      ENTITY_CATEGORIES.BOT,
      { type: "b" },
      FakeEntityClass,
    );
    expect(EntityRegistry.getTypes(ENTITY_CATEGORIES.BOT).sort()).toEqual([
      "a",
      "b",
    ]);
  });

  it("re-registering the same type overwrites the previous entry", () => {
    const first = { type: "pistol", damage: 10 };
    const second = { type: "pistol", damage: 99 };
    EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, first, FakeEntityClass);
    EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, second, FakeEntityClass);

    expect(EntityRegistry.getConfig(ENTITY_CATEGORIES.WEAPON, "pistol")).toBe(
      second,
    );
    expect(EntityRegistry.getTypes(ENTITY_CATEGORIES.WEAPON)).toHaveLength(1);
  });

  it("keeps categories independent", () => {
    EntityRegistry.register(
      ENTITY_CATEGORIES.ENEMY,
      { type: "shared" },
      FakeEntityClass,
    );
    expect(EntityRegistry.hasType(ENTITY_CATEGORIES.WEAPON, "shared")).toBe(
      false,
    );
  });
});
