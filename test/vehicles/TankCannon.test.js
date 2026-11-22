import { describe, it, expect, vi, beforeEach } from "vitest";
import { TankCannon } from "../../src/vehicles/TankCannon.js";
import { GameConfig } from "../../src/config/GameConfig.js";

function openMap(size = 60) {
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

const STATS = {
  maxDistance: 80, // beyond the far wall, so walls (not range) stop rounds
  shotOriginHeight: 1.25,
  damage: 200,
  splashRadius: 2,
  magazineSize: 5,
  reserveAmmo: 0,
  fireRate: 1000,
  reloadTime: 0,
  spread: 0,
  fireType: "semi",
  screenShake: 10,
};

function enemy(x, y, extra = {}) {
  return {
    id: `e${x}_${y}`,
    x,
    y,
    isDead: false,
    targetHeight: 2.5, // tall enough for any shot height used here
    ...extra,
  };
}

describe("TankCannon", () => {
  let cannon, events, player;

  beforeEach(() => {
    cannon = new TankCannon("CANNON", STATS);
    events = { emit: vi.fn() };
    // Facing +x along y = 30 from x = 5; the far wall is at x = 59.
    player = { x: 5, y: 30, angle: 0, pitch: 0, vehicle: { gunElevation: 0 } };
  });

  const fire = (enemies = []) =>
    cannon.fire({ player, enemies, map: openMap(), eventManager: events });

  const blast = () =>
    events.emit.mock.calls.find(([name]) => name === "explosion")[1];

  it("refuses to fire while the loader is cycling", () => {
    fire();
    expect(fire()).toEqual({ success: false, reason: "cannot_fire" });
  });

  it("takes trajectory pitch from the gun, not the camera", () => {
    player.pitch = 0.9;
    player.vehicle.gunElevation = -0.1;
    expect(cannon._getShotPitch(player)).toBe(-0.1);
    expect(cannon._getShotPitch({})).toBe(0);
  });

  it("detonates just short of a wall on a level shot", () => {
    const result = fire();
    expect(result.success).toBe(true);
    expect(result.screenShake).toBe(10);
    expect(blast().x).toBeCloseTo(59 - 0.3, 0);
    expect(blast().y).toBe(30);
  });

  it("bursts on the floor when aimed down", () => {
    player.vehicle.gunElevation = -0.1;
    fire();
    const floorDistance = 1.25 / Math.tan(0.1);
    expect(blast().x).toBeCloseTo(5 + floorDistance, 5);
  });

  it("bursts on the ceiling when aimed up", () => {
    player.vehicle.gunElevation = 0.1;
    fire();
    const headroom = GameConfig.MAP.CEILING_HEIGHT - 1.25;
    expect(blast().x).toBeCloseTo(5 + headroom / Math.tan(0.1), 5);
  });

  it("stops at the first enemy in the line of fire", () => {
    fire([enemy(15, 30)]);
    expect(blast().x).toBeGreaterThan(14.5);
    expect(blast().x).toBeLessThan(15.5);
  });

  it("splash damage falls off with distance and skips the dead", () => {
    const target = enemy(15, 30);
    const near = enemy(15, 31);
    const far = enemy(15, 35);
    const dead = enemy(15, 30.5, { isDead: true });
    const { hits } = fire([target, near, far, dead]);
    const byEnemy = new Map(hits.map((h) => [h.enemy, h.damage]));
    expect(byEnemy.get(target)).toBeGreaterThan(byEnemy.get(near));
    expect(byEnemy.has(far)).toBe(false);
    expect(byEnemy.has(dead)).toBe(false);
  });

  it("reports the shot with its pitch and splash radius", () => {
    player.vehicle.gunElevation = -0.05;
    fire();
    const fired = events.emit.mock.calls.find(([n]) => n === "weaponFired")[1];
    expect(fired.pitch).toBe(-0.05);
    expect(blast().radius).toBe(2);
  });

  it("fires without an event manager", () => {
    expect(cannon.fire({ player, enemies: [], map: openMap() }).success).toBe(
      true,
    );
  });
});
