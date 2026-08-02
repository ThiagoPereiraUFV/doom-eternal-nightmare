import { describe, it, expect, beforeAll } from "vitest";
import { WeaponFactory } from "../../src/weapons/WeaponFactory.js";
import { Weapon } from "../../src/weapons/Weapon.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../src/registry/EntityRegistry.js";

describe("WeaponFactory", () => {
  beforeAll(async () => {
    await WeaponFactory.init();
  });

  it("init() registers all shipped weapon model types", () => {
    const types = WeaponFactory.getTypes();
    expect(types).toEqual(
      expect.arrayContaining([
        "pistol",
        "shotgun",
        "rifle",
        "smg",
        "sniper",
        "grenade_launcher",
        "plasma",
      ]),
    );
  });

  it("init() is idempotent", async () => {
    await expect(WeaponFactory.init()).resolves.toBeUndefined();
  });

  it("hasType() reflects registration", () => {
    expect(WeaponFactory.hasType("pistol")).toBe(true);
    expect(WeaponFactory.hasType("not-a-real-weapon")).toBe(false);
  });

  it("create() is case-insensitive and returns an instance of Weapon", async () => {
    const weapon = await WeaponFactory.create("PISTOL");
    expect(weapon).toBeInstanceOf(Weapon);
    expect(weapon.name).toBe("PISTOL");
  });

  it("create() throws for a genuinely unknown weapon type", async () => {
    await expect(WeaponFactory.create("not-a-real-weapon")).rejects.toThrow(
      /Unknown weapon type/,
    );
  });

  it("creates a fresh instance each call", async () => {
    const a = await WeaponFactory.create("pistol");
    const b = await WeaponFactory.create("pistol");
    expect(a).not.toBe(b);
  });

  it("lazily loads a weapon module when it isn't already registered", async () => {
    // Simulate a type that init() hasn't (yet) registered — create() should
    // fall back to dynamically importing its conventional module path.
    const weaponMap = EntityRegistry._registry.get(ENTITY_CATEGORIES.WEAPON);
    const saved = weaponMap.get("pistol");
    weaponMap.delete("pistol");
    try {
      const weapon = await WeaponFactory.create("pistol");
      expect(weapon).toBeInstanceOf(Weapon);
    } finally {
      weaponMap.set("pistol", saved);
    }
  });

  it("_loadWeaponModule() returns null for a path that doesn't resolve", async () => {
    const result = await WeaponFactory._loadWeaponModule("does-not-exist");
    expect(result).toBeNull();
  });
});
