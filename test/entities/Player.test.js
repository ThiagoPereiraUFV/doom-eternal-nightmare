import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Player } from "../../src/entities/Player.js";
import { GameConfig } from "../../src/config/GameConfig.js";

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

function makeEventManager() {
  return { emit: vi.fn() };
}
function makeAudioSystem() {
  return { playSound: vi.fn() };
}
function makeWeapon(overrides = {}) {
  return {
    name: "PISTOL",
    currentMagazine: 10,
    recoilDecay: 0.8,
    fire: vi.fn(() => ({ success: true, recoil: 5, screenShake: 2 })),
    startReload: vi.fn(() => true),
    updateReload: vi.fn(() => false),
    getStatus: vi.fn(() => ({ name: "PISTOL" })),
    ...overrides,
  };
}

describe("Player", () => {
  let em, audio, player;

  beforeEach(() => {
    em = makeEventManager();
    audio = makeAudioSystem();
    player = new Player(10, 10, em, audio);
  });

  it("initializes health/stamina from GameConfig", () => {
    expect(player.health).toBe(GameConfig.PLAYER.MAX_HEALTH);
    expect(player.stamina).toBe(GameConfig.PLAYER.MAX_STAMINA);
    expect(player.currentWeapon).toBeNull();
    expect(player.weapons).toEqual([]);
  });

  describe("weapon inventory", () => {
    it("addWeapon() adds and auto-selects the first weapon", () => {
      const w = makeWeapon();
      player.addWeapon(w);
      expect(player.weapons).toEqual([w]);
      expect(player.currentWeapon).toBe(w);
    });

    it("nextWeapon()/previousWeapon() cycle and emit weaponChanged", () => {
      const w1 = makeWeapon({ name: "A" });
      const w2 = makeWeapon({ name: "B" });
      player.addWeapon(w1);
      player.addWeapon(w2);

      player.nextWeapon();
      expect(player.currentWeapon).toBe(w2);
      expect(em.emit).toHaveBeenCalledWith("weaponChanged", w2);

      player.nextWeapon(); // wraps back to w1
      expect(player.currentWeapon).toBe(w1);

      player.previousWeapon(); // wraps to w2
      expect(player.currentWeapon).toBe(w2);
    });

    it("nextWeapon()/previousWeapon() are no-ops with an empty inventory", () => {
      expect(() => player.nextWeapon()).not.toThrow();
      expect(() => player.previousWeapon()).not.toThrow();
      expect(em.emit).not.toHaveBeenCalled();
    });

    it("switchWeapon() selects by index and ignores out-of-range values", () => {
      const w1 = makeWeapon({ name: "A" });
      const w2 = makeWeapon({ name: "B" });
      player.addWeapon(w1);
      player.addWeapon(w2);

      player.switchWeapon(1);
      expect(player.currentWeapon).toBe(w2);

      player.switchWeapon(99);
      expect(player.currentWeapon).toBe(w2); // unchanged
      player.switchWeapon(-1);
      expect(player.currentWeapon).toBe(w2); // unchanged
    });
  });

  describe("move", () => {
    it("moves forward and applies head bob", () => {
      player.move(1, 0, OPEN_MAP, 0.016);
      expect(player.x).toBeGreaterThan(10);
      expect(player.headBob).toBeGreaterThan(0);
    });

    it("does not move into a wall on the X axis", () => {
      player.x = 1.05;
      player.y = 1.05;
      player.angle = Math.PI; // facing -x, toward the wall
      player.move(1, 0, OPEN_MAP, 0.016);
      expect(player.x).toBeGreaterThanOrEqual(1);
    });

    it("does not move into a wall on the Y axis", () => {
      player.x = 1.05;
      player.y = 1.05;
      player.angle = -Math.PI / 2; // facing -y, toward the top wall
      player.move(1, 0, OPEN_MAP, 0.016);
      expect(player.y).toBeGreaterThanOrEqual(1);
    });

    it("drains stamina while sprinting forward", () => {
      player.isSprinting = true;
      const before = player.stamina;
      player.move(1, 0, OPEN_MAP, 0.016);
      expect(player.stamina).toBeLessThan(before);
    });

    it("recovers stamina when not sprinting", () => {
      player.stamina = 50;
      player.move(0, 0, OPEN_MAP, 0.016);
      expect(player.stamina).toBeGreaterThan(50);
    });

    it("clamps stamina within [0, maxStamina]", () => {
      player.stamina = 0;
      player.isSprinting = true;
      player.move(1, 0, OPEN_MAP, 0.016);
      expect(player.stamina).toBeGreaterThanOrEqual(0);
    });

    it("does not head-bob when standing still", () => {
      player.headBob = 0;
      player.move(0, 0, OPEN_MAP, 0.016);
      expect(player.headBob).toBe(0);
    });
  });

  describe("rotate/look", () => {
    it("rotate() scales by ROTATION_SPEED", () => {
      player.rotate(1);
      expect(player.angle).toBeCloseTo(GameConfig.PLAYER.ROTATION_SPEED);
    });

    it("look() applies yaw directly and clamps pitch", () => {
      player.look(0.5, 0.1);
      expect(player.angle).toBeCloseTo(0.5);
      expect(player.pitch).toBeCloseTo(0.1);

      player.look(0, 100); // way beyond max pitch
      expect(player.pitch).toBeCloseTo(GameConfig.INPUT.MAX_LOOK_PITCH);

      player.look(0, -1000);
      expect(player.pitch).toBeCloseTo(-GameConfig.INPUT.MAX_LOOK_PITCH);
    });
  });

  describe("shoot", () => {
    it("returns no_weapon when unarmed", () => {
      const result = player.shoot({});
      expect(result).toEqual({ success: false, reason: "no_weapon" });
    });

    it("fires the weapon, plays sound, applies recoil", () => {
      const w = makeWeapon();
      player.addWeapon(w);
      const result = player.shoot({ map: OPEN_MAP, enemies: [] });
      expect(result.success).toBe(true);
      expect(audio.playSound).toHaveBeenCalledWith("shoot", { weapon: w });
      expect(player.recoilOffset).toBeGreaterThan(0);
    });

    it("processes a single enemy hit", () => {
      const enemy = { takeDamage: vi.fn() };
      const w = makeWeapon({
        fire: vi.fn(() => ({
          success: true,
          hit: { type: "enemy", enemy, damage: 10, x: 1, y: 1 },
        })),
      });
      player.addWeapon(w);
      player.shoot({ map: OPEN_MAP, enemies: [enemy] });
      expect(enemy.takeDamage).toHaveBeenCalledWith(10, em, {
        x: player.x,
        y: player.y,
      });
      expect(audio.playSound).toHaveBeenCalledWith("hit");
      expect(em.emit).toHaveBeenCalledWith(
        "enemyHit",
        expect.objectContaining({ enemy, damage: 10 }),
      );
    });

    it("processes multiple hits from a shotgun-style spread", () => {
      const enemy1 = { takeDamage: vi.fn() };
      const enemy2 = { takeDamage: vi.fn() };
      const w = makeWeapon({
        fire: vi.fn(() => ({
          success: true,
          hits: [
            { type: "enemy", enemy: enemy1, damage: 5, x: 1, y: 1 },
            { type: "enemy", enemy: enemy2, damage: 5, x: 2, y: 2 },
            { type: "wall" },
          ],
        })),
      });
      player.addWeapon(w);
      player.shoot({ map: OPEN_MAP, enemies: [enemy1, enemy2] });
      expect(enemy1.takeDamage).toHaveBeenCalled();
      expect(enemy2.takeDamage).toHaveBeenCalled();
    });

    it("plays empty sound on a dry-fire attempt", () => {
      const w = makeWeapon({
        currentMagazine: 0,
        fire: vi.fn(() => ({ success: false, reason: "cannot_fire" })),
      });
      player.addWeapon(w);
      player.shoot({ map: OPEN_MAP, enemies: [] });
      expect(audio.playSound).toHaveBeenCalledWith("empty");
    });

    it("does not play empty sound when cannot_fire but magazine is not empty (e.g. reloading)", () => {
      const w = makeWeapon({
        currentMagazine: 5,
        fire: vi.fn(() => ({ success: false, reason: "cannot_fire" })),
      });
      player.addWeapon(w);
      player.shoot({ map: OPEN_MAP, enemies: [] });
      expect(audio.playSound).not.toHaveBeenCalledWith("empty");
    });
  });

  describe("reload", () => {
    it("starts reload and emits event when weapon allows it", () => {
      const w = makeWeapon();
      player.addWeapon(w);
      player.reload();
      expect(audio.playSound).toHaveBeenCalledWith("reload", { weapon: w });
      expect(em.emit).toHaveBeenCalledWith("reloadStarted", w);
    });

    it("does nothing when weapon refuses to start reload", () => {
      const w = makeWeapon({ startReload: vi.fn(() => false) });
      player.addWeapon(w);
      player.reload();
      expect(audio.playSound).not.toHaveBeenCalledWith("reload", { weapon: w });
    });

    it("is a no-op with no weapon equipped", () => {
      expect(() => player.reload()).not.toThrow();
    });
  });

  describe("takeDamage / heal", () => {
    it("reduces health and emits playerDamaged", () => {
      player.takeDamage(20);
      expect(player.health).toBe(GameConfig.PLAYER.MAX_HEALTH - 20);
      expect(em.emit).toHaveBeenCalledWith("playerDamaged", {
        amount: 20,
        currentHealth: player.health,
      });
    });

    it("clamps health at 0 and emits playerDied", () => {
      player.takeDamage(99999);
      expect(player.health).toBe(0);
      expect(em.emit).toHaveBeenCalledWith("playerDied");
    });

    it("increases bloodLoss proportionally, capped at 1", () => {
      player.takeDamage(50);
      expect(player.bloodLoss).toBeCloseTo(0.5);
      player.takeDamage(500);
      expect(player.bloodLoss).toBe(1);
    });

    it("heal() restores health up to maxHealth and reduces bloodLoss", () => {
      player.health = 50;
      player.bloodLoss = 0.5;
      player.heal(30);
      expect(player.health).toBe(80);
      expect(player.bloodLoss).toBeCloseTo(0.2);
      expect(em.emit).toHaveBeenCalledWith("playerHealed", {
        amount: 30,
        currentHealth: 80,
      });
    });

    it("heal() does not exceed maxHealth", () => {
      player.health = 95;
      player.heal(50);
      expect(player.health).toBe(GameConfig.PLAYER.MAX_HEALTH);
    });

    it("heal() does not drop bloodLoss below 0", () => {
      player.bloodLoss = 0;
      player.heal(10);
      expect(player.bloodLoss).toBe(0);
    });
  });

  describe("update", () => {
    it("completes a weapon reload and emits reloadCompleted", () => {
      const w = makeWeapon({ updateReload: vi.fn(() => true) });
      player.addWeapon(w);
      player.update(0.016);
      expect(audio.playSound).toHaveBeenCalledWith("reload_end", { weapon: w });
      expect(em.emit).toHaveBeenCalledWith("reloadCompleted", w);
    });

    it("decays recoilOffset and screenShake toward zero", () => {
      player.recoilOffset = 10;
      player.screenShake = { x: 5, y: -5 };
      for (let i = 0; i < 50; i++) {
        player.update(0.016);
      }
      expect(player.recoilOffset).toBe(0);
      expect(player.screenShake.x).toBe(0);
      expect(player.screenShake.y).toBe(0);
    });

    it("works with no weapon equipped", () => {
      expect(() => player.update(0.016)).not.toThrow();
    });
  });

  describe("getStatus", () => {
    it("reports null weapon status when unarmed", () => {
      const status = player.getStatus();
      expect(status.weapon).toBeNull();
      expect(status.health).toBe(player.health);
      expect(status.position).toEqual({ x: player.x, y: player.y });
    });

    it("delegates to the current weapon's getStatus()", () => {
      const w = makeWeapon();
      player.addWeapon(w);
      const status = player.getStatus();
      expect(status.weapon).toEqual({ name: "PISTOL" });
    });
  });
});

describe("Player vehicles", () => {
  let em, player, vehicle, pistol, rifle;

  function openMap(size = 30) {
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

  beforeEach(() => {
    em = { emit: vi.fn() };
    player = new Player(10, 10, em, { playSound: vi.fn() });
    pistol = { name: "PISTOL" };
    rifle = { name: "RIFLE" };
    player.addWeapon(pistol);
    player.addWeapon(rifle);
    vehicle = {
      x: 15,
      y: 15,
      speed: 3,
      occupant: null,
      weapon: { name: "CANNON" },
      exitPoints: vi.fn(() => [
        { x: 15, y: 0.5 }, // inside the border wall
        { x: 15, y: 17 },
      ]),
    };
    player.angle = 0.8;
  });

  it("enterVehicle seats the player and swaps to the vehicle's weapon", () => {
    player.enterVehicle(vehicle);
    expect(player.vehicle).toBe(vehicle);
    expect(vehicle.occupant).toBe(player);
    expect(vehicle.turretAngle).toBe(0.8);
    expect([player.x, player.y]).toEqual([15, 15]);
    expect(player.currentWeapon).toBe(vehicle.weapon);
    expect(em.emit).toHaveBeenCalledWith("weaponChanged", vehicle.weapon);
  });

  it("weapon switching is locked while driving", () => {
    player.enterVehicle(vehicle);
    player.nextWeapon();
    player.previousWeapon();
    player.switchWeapon(1);
    expect(player.currentWeapon).toBe(vehicle.weapon);
  });

  it("exitVehicle dismounts at the first open point and restores the gun", () => {
    player.switchWeapon(1);
    player.enterVehicle(vehicle);
    expect(player.exitVehicle(openMap())).toBe(true);
    expect([player.x, player.y]).toEqual([15, 17]);
    expect(player.vehicle).toBeNull();
    expect(vehicle.occupant).toBeNull();
    expect(vehicle.speed).toBe(0);
    expect(player.currentWeapon).toBe(rifle);
  });

  it("exitVehicle honours extra obstacles and fails when boxed in", () => {
    player.enterVehicle(vehicle);
    expect(player.exitVehicle(openMap(), () => true)).toBe(false);
    expect(player.vehicle).toBe(vehicle);
  });

  it("exitVehicle is a no-op on foot", () => {
    expect(player.exitVehicle(openMap())).toBe(false);
  });

  it("exitVehicle leaves no weapon selected for an unarmed player", () => {
    const unarmed = new Player(10, 10, em, { playSound: vi.fn() });
    unarmed.enterVehicle(vehicle);
    unarmed.exitVehicle(openMap());
    expect(unarmed.currentWeapon).toBeNull();
  });
});
