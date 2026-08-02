import { describe, it, expect, vi } from "vitest";
import { BotFollowState } from "../../src/ai/BotFollowState.js";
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

function makeBot(overrides = {}) {
  return {
    x: 10,
    y: 10,
    angle: 0,
    speed: 0.1,
    lastAttackTime: 0,
    eventManager: { emit: vi.fn() },
    audioSystem: { playSound: vi.fn() },
    angleTo(x, y) {
      return Math.atan2(y - this.y, x - this.x);
    },
    ...overrides,
  };
}

describe("BotFollowState", () => {
  it("has the name 'follow'", () => {
    expect(new BotFollowState().name).toBe("follow");
  });

  it("engages a visible enemy in attack range instead of following", () => {
    const state = new BotFollowState();
    const bot = makeBot({ x: 10, y: 10 });
    const enemy = { x: 12, y: 10, isDead: false, takeDamage: vi.fn() };
    const player = { x: 5, y: 5, angle: 0 };
    state.execute(bot, player, [enemy], OPEN_MAP, 0.016);
    // Engaging means it navigated/attacked relative to the enemy, not the player.
    expect(
      bot.x !== 10 || enemy.takeDamage.mock.calls.length > 0 || bot.angle !== 0,
    ).toBe(true);
  });

  it("teleport-nudges toward the player when far beyond FOLLOW_MAX_DISTANCE", () => {
    const state = new BotFollowState();
    const bot = makeBot({ x: 0, y: 0 });
    const player = { x: 10, y: 10, angle: 0 };
    state.execute(bot, player, [], OPEN_MAP, 0.016);
    const dist = Math.hypot(bot.x - player.x, bot.y - player.y);
    expect(dist).toBeCloseTo(GameConfig.BOT.FOLLOW_DESIRED_DISTANCE, 1);
  });

  it("navigates toward the player when farther than the desired distance", () => {
    const state = new BotFollowState();
    const bot = makeBot({ x: 10, y: 10 });
    const player = {
      x: 10 + GameConfig.BOT.FOLLOW_DESIRED_DISTANCE + 1,
      y: 10,
      angle: 0,
    };
    state.execute(bot, player, [], OPEN_MAP, 0.016);
    expect(bot.x).toBeGreaterThan(10);
  });

  it("faces the player and holds position when already close enough", () => {
    const state = new BotFollowState();
    const bot = makeBot({ x: 10, y: 10 });
    const player = { x: 10.5, y: 10, angle: 0 };
    state.execute(bot, player, [], OPEN_MAP, 0.016);
    expect(bot.x).toBe(10);
    expect(bot.y).toBe(10);
    expect(bot.angle).toBeCloseTo(0);
  });
});
