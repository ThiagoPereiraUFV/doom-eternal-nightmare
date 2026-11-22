import { describe, it, expect, beforeAll, vi } from "vitest";
import * as THREE from "three";
import { WeaponFactory } from "../../src/weapons/WeaponFactory.js";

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

function makeMaterials() {
  const mat = () => new THREE.MeshStandardMaterial({ color: 0xffffff });
  return {
    metal: mat(),
    dark: mat(),
    steel: mat(),
    bright: mat(),
    wood: mat(),
    rubber: mat(),
    glass: mat(),
    scope: mat(),
  };
}

// Smoke-tests every weapon model that self-registers with EntityRegistry:
// builds its first-person mesh and fires it against an enemy, a miss, and
// an out-of-ammo attempt, exercising each weapon's bespoke fire() logic.
describe.each([
  "pistol",
  "shotgun",
  "rifle",
  "smg",
  "sniper",
  "grenade_launcher",
  "plasma",
  "m4a1",
])("weapon model: %s", (type) => {
  beforeAll(async () => {
    await WeaponFactory.init();
  });

  it("builds its 3D mesh without throwing", async () => {
    const weapon = await WeaponFactory.create(type);
    const group = new THREE.Group();
    expect(() => weapon.buildModel(group, makeMaterials())).not.toThrow();
    expect(group.children.length).toBeGreaterThan(0);
  });

  it("fires and hits an enemy directly in front of the player", async () => {
    const weapon = await WeaponFactory.create(type);
    const player = { x: 1.5, y: 1.5, angle: 0, pitch: 0 };
    const enemy = {
      id: 1,
      x: 4,
      y: 1.5,
      isDead: false,
      targetHeight: 2,
      targetCenterHeight: 1,
    };
    const eventManager = { emit: vi.fn() };
    const audioSystem = { playSound: vi.fn() };
    const result = weapon.fire({
      player,
      enemies: [enemy],
      map: OPEN_MAP,
      eventManager,
      audioSystem,
    });
    expect(result.success).toBe(true);
    expect(eventManager.emit).toHaveBeenCalledWith(
      "weaponFired",
      expect.any(Object),
    );
  });

  it("fires cleanly with no enemies present (pure miss/wall path)", async () => {
    const weapon = await WeaponFactory.create(type);
    const player = { x: 1.5, y: 1.5, angle: 0, pitch: 0 };
    const result = weapon.fire({
      player,
      enemies: [],
      map: OPEN_MAP,
      eventManager: { emit: vi.fn() },
      audioSystem: { playSound: vi.fn() },
    });
    expect(result.success).toBe(true);
  });

  it("refuses to fire with an empty magazine", async () => {
    const weapon = await WeaponFactory.create(type);
    weapon.currentMagazine = 0;
    const result = weapon.fire({
      player: { x: 1.5, y: 1.5, angle: 0, pitch: 0 },
      enemies: [],
      map: OPEN_MAP,
      eventManager: { emit: vi.fn() },
      audioSystem: { playSound: vi.fn() },
    });
    expect(result).toEqual({ success: false, reason: "cannot_fire" });
  });

  it("consumes one round from the magazine per shot", async () => {
    const weapon = await WeaponFactory.create(type);
    const before = weapon.currentMagazine;
    weapon.fire({
      player: { x: 1.5, y: 1.5, angle: 0, pitch: 0 },
      enemies: [],
      map: OPEN_MAP,
      eventManager: { emit: vi.fn() },
      audioSystem: { playSound: vi.fn() },
    });
    expect(weapon.currentMagazine).toBe(before - 1);
  });
});
