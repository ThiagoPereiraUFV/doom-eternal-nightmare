import { describe, it, expect, vi } from "vitest";
import { BotMountedState } from "../../src/ai/BotMountedState.js";

function bigOpenMap(size = 30) {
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

function makeVehicle() {
  return {
    x: 15,
    y: 15,
    turretAngle: 0.7,
    seatPosition: vi.fn(() => ({ x: 15.5, y: 14.6, elevation: 0.7 })),
  };
}

function makeBot(overrides = {}) {
  return {
    x: 0,
    y: 0,
    angle: 0,
    elevation: 0,
    lastAttackTime: 0,
    eventManager: { emit: vi.fn() },
    audioSystem: { playSound: vi.fn() },
    angleTo(x, y) {
      return Math.atan2(y - this.y, x - this.x);
    },
    ...overrides,
  };
}

describe("BotMountedState", () => {
  const state = new BotMountedState();

  it("is named 'mounted'", () => {
    expect(state.name).toBe("mounted");
  });

  it("keeps a rider without a hatch inside the hull, doing nothing", () => {
    const vehicle = makeVehicle();
    const bot = makeBot({ vehicle, seatIndex: null });
    state.execute(bot, {}, [], OPEN_MAP, 0.016);
    expect([bot.x, bot.y]).toEqual([15, 15]);
    expect(vehicle.seatPosition).not.toHaveBeenCalled();
  });

  it("locks a hatch rider to its seat and faces the turret's aim", () => {
    const vehicle = makeVehicle();
    const bot = makeBot({ vehicle, seatIndex: 1 });
    state.execute(bot, {}, [], OPEN_MAP, 0.016);
    expect(vehicle.seatPosition).toHaveBeenCalledWith(1);
    expect([bot.x, bot.y, bot.elevation]).toEqual([15.5, 14.6, 0.7]);
    expect(bot.angle).toBe(0.7);
  });

  it("shoots at an enemy in range from the hatch", () => {
    const vehicle = makeVehicle();
    const bot = makeBot({ vehicle, seatIndex: 0 });
    const enemy = { x: 20, y: 14.6, isDead: false, takeDamage: vi.fn() };
    state.execute(bot, {}, [enemy], OPEN_MAP, 0.016);
    expect(enemy.takeDamage).toHaveBeenCalled();
    expect(bot.angle).toBeCloseTo(0);
  });
});
