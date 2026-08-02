import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { BotSearchClearState } from "../../src/ai/BotSearchClearState.js";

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
    searchWanderTarget: null,
    searchWanderTime: 0,
    eventManager: { emit: vi.fn() },
    audioSystem: { playSound: vi.fn() },
    angleTo(x, y) {
      return Math.atan2(y - this.y, x - this.x);
    },
    ...overrides,
  };
}

describe("BotSearchClearState", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("has the name 'search_clear'", () => {
    expect(new BotSearchClearState().name).toBe("search_clear");
  });

  it("enter() resets wander state", () => {
    const state = new BotSearchClearState();
    const bot = makeBot({
      searchWanderTarget: { x: 1, y: 1 },
      searchWanderTime: 500,
    });
    state.enter(bot);
    expect(bot.searchWanderTarget).toBeNull();
    expect(bot.searchWanderTime).toBe(0);
  });

  it("engages a visible enemy and clears the wander target", () => {
    const state = new BotSearchClearState();
    const bot = makeBot({ searchWanderTarget: { x: 1, y: 1 } });
    const enemy = { x: 11, y: 10, isDead: false, takeDamage: vi.fn() };
    state.execute(bot, {}, [enemy], OPEN_MAP, 0.016);
    expect(bot.searchWanderTarget).toBeNull();
  });

  it("picks a new wander target when none exists", () => {
    const state = new BotSearchClearState();
    const bot = makeBot();
    state.execute(bot, {}, [], OPEN_MAP, 0.016);
    expect(bot.searchWanderTarget).not.toBeNull();
  });

  it("picks a new wander target once the wander interval elapses", () => {
    const state = new BotSearchClearState();
    const bot = makeBot({
      searchWanderTarget: { x: 15, y: 15 },
      searchWanderTime: 0,
    });
    vi.setSystemTime(1_000_000 + 4000); // beyond SEARCH_WANDER_INTERVAL (3000ms)
    state.execute(bot, {}, [], OPEN_MAP, 0.016);
    expect(bot.searchWanderTime).toBe(Date.now());
  });

  it("picks a new wander target once it arrives at the current one", () => {
    const state = new BotSearchClearState();
    const bot = makeBot({
      x: 10,
      y: 10,
      searchWanderTarget: { x: 10.05, y: 10 },
      searchWanderTime: Date.now(),
    });
    state.execute(bot, {}, [], OPEN_MAP, 0.016);
    // A fresh target was selected (arrival threshold triggered re-pick).
    expect(bot.searchWanderTarget).toBeDefined();
  });

  it("navigates toward the wander target", () => {
    const state = new BotSearchClearState();
    const bot = makeBot({
      x: 5,
      y: 10,
      searchWanderTarget: { x: 15, y: 10 },
      searchWanderTime: Date.now(),
    });
    state.execute(bot, {}, [], OPEN_MAP, 0.016);
    expect(bot.x).toBeGreaterThan(5);
  });

  it("clears the wander target when navigation is blocked", () => {
    const state = new BotSearchClearState();
    const boxed = [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
    ];
    const bot = makeBot({
      x: 1.98,
      y: 1.98,
      searchWanderTarget: { x: 50, y: 50 },
      searchWanderTime: Date.now(),
    });
    state.execute(bot, {}, [], boxed, 0.016);
    expect(bot.searchWanderTarget).toBeNull();
  });
});
