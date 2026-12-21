import { describe, it, expect } from "vitest";
import * as THREE from "three";

const { M1Abrams } = await import("../../../src/vehicles/models/m1_abrams.js");
const { TankCannon } = await import("../../../src/vehicles/TankCannon.js");
const { GameConfig } = await import("../../../src/config/GameConfig.js");

describe("M1Abrams", () => {
  it("is a drivable vehicle armed with a tank cannon and two hatch seats", () => {
    const tank = new M1Abrams(5, 6, 0.5);
    expect(tank.name).toBe("M1 ABRAMS");
    expect([tank.x, tank.y, tank.angle]).toEqual([5, 6, 0.5]);
    expect(tank.weapon).toBeInstanceOf(TankCannon);
    expect(tank.seats).toHaveLength(2);
    expect(tank.weapon.shotOriginHeight).toBeCloseTo(tank.muzzleHeight);
  });

  it("caps gun elevation so the barrel tip stays under the ceiling", () => {
    const tank = new M1Abrams(0, 0);
    expect(tank.maxGunElevation).toBeLessThan(0.349); // below the real +20°
    // 2.43-unit barrel from the trunnion, tip radius ~0.06
    const tipTop =
      tank.muzzleHeight + 2.433 * Math.sin(tank.maxGunElevation) + 0.06;
    expect(tipTop).toBeLessThan(GameConfig.MAP.CEILING_HEIGHT);
    expect(tank.minGunElevation).toBeCloseTo(-0.1745);
  });

  it("builds hull, traversing turret and elevating gun", () => {
    const tank = new M1Abrams(0, 0);
    const root = new THREE.Group();
    tank.buildModel(root);
    expect(tank.turretPivot).toBeInstanceOf(THREE.Group);
    expect(tank.turretPivot.children).toContain(tank.gunPivot);

    // Zero rotation leaves the muzzle where it was modelled.
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(tank.gunPivot, true);
    expect(box.max.z).toBeCloseTo(3.57, 1);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 1);
  });

  it("stays inside its collision footprint and under the ceiling", () => {
    const tank = new M1Abrams(0, 0);
    const root = new THREE.Group();
    tank.buildModel(root);
    const box = new THREE.Box3().setFromObject(root, true);
    expect(box.max.y).toBeLessThanOrEqual(GameConfig.MAP.CEILING_HEIGHT);
    expect(box.min.y).toBeGreaterThanOrEqual(-0.02);
    expect(box.max.x - box.min.x).toBeLessThanOrEqual(tank.width + 0.05);
  });
});
