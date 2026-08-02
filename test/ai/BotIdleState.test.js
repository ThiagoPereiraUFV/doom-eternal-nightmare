import { describe, it, expect, vi } from "vitest";
import { BotIdleState } from "../../src/ai/BotIdleState.js";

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

function makeBot(overrides = {}) {
  return {
    x: 10,
    y: 10,
    angle: 0,
    lastAttackTime: 0,
    eventManager: { emit: vi.fn() },
    audioSystem: { playSound: vi.fn() },
    angleTo(x, y) {
      return Math.atan2(y - this.y, x - this.x);
    },
    ...overrides,
  };
}

describe("BotIdleState", () => {
  it("has the name 'stop'", () => {
    expect(new BotIdleState().name).toBe("stop");
  });

  it("attacks an enemy within close range", () => {
    const state = new BotIdleState();
    const bot = makeBot();
    const enemy = { x: 11, y: 10, isDead: false, takeDamage: vi.fn() };
    state.execute(bot, {}, [enemy], OPEN_MAP, 0.016);
    expect(enemy.takeDamage).toHaveBeenCalled();
  });

  it("does nothing when no enemy is within close range", () => {
    const state = new BotIdleState();
    const bot = makeBot();
    const farEnemy = { x: 19, y: 10, isDead: false, takeDamage: vi.fn() };
    expect(() =>
      state.execute(bot, {}, [farEnemy], OPEN_MAP, 0.016),
    ).not.toThrow();
    expect(farEnemy.takeDamage).not.toHaveBeenCalled();
    expect(bot.x).toBe(10);
    expect(bot.y).toBe(10);
  });

  it("holds position (never moves) even when engaging", () => {
    const state = new BotIdleState();
    const bot = makeBot();
    const enemy = { x: 11, y: 10, isDead: false, takeDamage: vi.fn() };
    state.execute(bot, {}, [enemy], OPEN_MAP, 0.016);
    expect(bot.x).toBe(10);
    expect(bot.y).toBe(10);
  });
});
