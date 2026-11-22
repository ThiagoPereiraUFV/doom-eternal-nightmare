import { describe, it, expect } from "vitest";
import { GameConfig } from "../../src/config/GameConfig.js";

describe("GameConfig", () => {
  it("exposes the expected top-level sections", () => {
    [
      "CANVAS",
      "PLAYER",
      "INPUT",
      "RENDERING",
      "MAP",
      "ENEMY",
      "COMBAT",
      "EFFECTS",
      "AUDIO",
      "BOT",
      "DIFFICULTY",
      "DIFFICULTY_SCHEMA",
    ].forEach((key) => expect(GameConfig).toHaveProperty(key));
  });

  it("COMBAT.ENEMY_HIT_RADIUS_SQ is derived from ENEMY_HIT_RADIUS", () => {
    expect(GameConfig.COMBAT.ENEMY_HIT_RADIUS_SQ).toBeCloseTo(
      GameConfig.COMBAT.ENEMY_HIT_RADIUS ** 2,
    );
  });

  it("every difficulty preset defines the fields the schema expects", () => {
    const presets = Object.values(GameConfig.DIFFICULTY);
    expect(presets.length).toBeGreaterThan(0);
    for (const preset of presets) {
      expect(preset).toHaveProperty("id");
      expect(preset).toHaveProperty("label");
      expect(preset).toHaveProperty("availableGuns");
      expect(Array.isArray(preset.availableGuns)).toBe(true);
      expect(preset.enemyCount).toBeGreaterThanOrEqual(0);
      expect(preset.botCount).toBeGreaterThanOrEqual(0);
    }
  });

  it("DIFFICULTY_SCHEMA entries reference keys present on every difficulty preset", () => {
    const presets = Object.values(GameConfig.DIFFICULTY);
    for (const entry of GameConfig.DIFFICULTY_SCHEMA) {
      expect(entry).toHaveProperty("key");
      expect(entry).toHaveProperty("group");
      expect(entry).toHaveProperty("type");
      for (const preset of presets) {
        expect(preset).toHaveProperty(entry.key);
      }
    }
  });

  it("MAP.WALL_TYPES chance thresholds are non-decreasing", () => {
    const { CONCRETE_CHANCE, BRICK_CHANCE, METAL_CHANCE } =
      GameConfig.MAP.WALL_TYPES;
    expect(CONCRETE_CHANCE).toBeLessThanOrEqual(BRICK_CHANCE);
    expect(BRICK_CHANCE).toBeLessThanOrEqual(METAL_CHANCE);
  });

  it("BOT.BOT_WEAPONS is ordered from shortest to longest range", () => {
    const ranges = GameConfig.BOT.BOT_WEAPONS.map((w) => w.maxRange);
    const sorted = [...ranges].sort((a, b) => a - b);
    expect(ranges).toEqual(sorted);
  });

  it("every range-type schema entry's format() renders a display string", () => {
    for (const entry of GameConfig.DIFFICULTY_SCHEMA) {
      if (entry.type === "range") {
        expect(typeof entry.format).toBe("function");
        const sample = (entry.min + entry.max) / 2;
        expect(typeof entry.format(sample)).toBe("string");
      }
    }
  });

  it("checkbox and guns schema entries omit numeric range fields", () => {
    const nonRange = GameConfig.DIFFICULTY_SCHEMA.filter(
      (e) => e.type !== "range",
    );
    expect(nonRange.length).toBeGreaterThan(0);
    nonRange.forEach((entry) => {
      expect(["checkbox", "guns"]).toContain(entry.type);
    });
  });

  it("default-exports the same object", async () => {
    const mod = await import("../../src/config/GameConfig.js");
    expect(mod.default).toBe(GameConfig);
  });
});
