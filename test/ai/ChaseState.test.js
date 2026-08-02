import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ChaseState } from "../../src/ai/ChaseState.js";
import { GameConfig } from "../../src/config/GameConfig.js";

const OPEN_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ...Array.from({ length: 18 }, () => [
    1,
    ...Array.from({ length: 18 }, () => 0),
    1,
  ]),
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

function makeEnemy(overrides = {}) {
  return {
    x: 5,
    y: 5,
    speed: 0.1,
    lastAttackTime: 0,
    stuckCounter: 0,
    lastKnownPlayerPosition: null,
    lastSawPlayerTime: 0,
    setState: vi.fn(),
    ...overrides,
  };
}

describe("ChaseState", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("has the name 'Chase'", () => {
    expect(new ChaseState().name).toBe("Chase");
  });

  it("switches to SEARCH when the player is too far and no bot is nearer", () => {
    const state = new ChaseState();
    const enemy = makeEnemy({ x: 1.5, y: 1.5 });
    const player = {
      x: 1.5 + GameConfig.ENEMY.LOSE_CHASE_DISTANCE + 5,
      y: 1.5,
    };
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    expect(enemy.setState).toHaveBeenCalledWith(
      GameConfig.ENEMY.AI_STATES.SEARCH,
    );
  });

  it("attacks the player when within attack distance", () => {
    const state = new ChaseState();
    const enemy = makeEnemy({ x: 1.5, y: 1.5, lastAttackTime: 0 });
    const player = {
      x: 1.5 + GameConfig.ENEMY.ATTACK_DISTANCE / 2,
      y: 1.5,
      takeDamage: vi.fn(),
    };
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    expect(player.takeDamage).toHaveBeenCalledWith(
      GameConfig.ENEMY.ATTACK_DAMAGE,
    );
    expect(enemy.lastAttackTime).toBe(Date.now());
  });

  it("respects the attack cooldown", () => {
    const state = new ChaseState();
    const enemy = makeEnemy({
      x: 1.5,
      y: 1.5,
      lastAttackTime: Date.now(),
    });
    const player = {
      x: 1.5 + GameConfig.ENEMY.ATTACK_DISTANCE / 2,
      y: 1.5,
      takeDamage: vi.fn(),
    };
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    expect(player.takeDamage).not.toHaveBeenCalled();
  });

  it("moves toward the player when in range but not adjacent", () => {
    const state = new ChaseState();
    vi.spyOn(Math, "random").mockReturnValue(0.99); // avoid the strafe roll
    const enemy = makeEnemy({ x: 1.5, y: 1.5 });
    const player = { x: 8, y: 1.5 };
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    expect(enemy.x).toBeGreaterThan(1.5);
  });

  it("targets a closer visible bot over the player", () => {
    const state = new ChaseState();
    const enemy = makeEnemy({ x: 1.5, y: 1.5, lastAttackTime: 0 });
    const player = { x: 18, y: 1.5, takeDamage: vi.fn() };
    const bot = {
      x: 1.5 + GameConfig.ENEMY.ATTACK_DISTANCE / 2,
      y: 1.5,
      isDead: false,
      takeDamage: vi.fn(),
    };
    state.execute(enemy, player, OPEN_MAP, 0.016, [bot]);
    expect(bot.takeDamage).toHaveBeenCalled();
    expect(player.takeDamage).not.toHaveBeenCalled();
  });

  it("skips dead bots when picking a target", () => {
    const state = new ChaseState();
    const enemy = makeEnemy({ x: 1.5, y: 1.5 });
    const player = { x: 8, y: 1.5, takeDamage: vi.fn() };
    const deadBot = {
      x: 2,
      y: 1.5,
      isDead: true,
      takeDamage: vi.fn(),
    };
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    state.execute(enemy, player, OPEN_MAP, 0.016, [deadBot]);
    expect(deadBot.takeDamage).not.toHaveBeenCalled();
  });

  it("records last-known player position while player is visible", () => {
    const state = new ChaseState();
    const enemy = makeEnemy({ x: 1.5, y: 1.5 });
    const player = { x: 8, y: 1.5 };
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    expect(enemy.lastKnownPlayerPosition).toEqual({ x: 8, y: 1.5 });
    expect(enemy.lastSawPlayerTime).toBe(Date.now());
  });

  it("strafes around the player at medium range instead of closing in", () => {
    const state = new ChaseState();
    // Below STRAFE_CHANCE so the roll succeeds, and below STRAFE_PERPENDICULAR
    // so the perpendicular direction is fixed.
    vi.spyOn(Math, "random").mockReturnValue(0.01);
    const enemy = makeEnemy({ x: 5, y: 5 });
    const player = { x: 5 + GameConfig.ENEMY.STRAFE_DISTANCE - 1, y: 5 };
    const before = { x: enemy.x, y: enemy.y };
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    // Strafing moves perpendicular to the player, not straight toward them.
    expect(enemy.y).not.toBe(before.y);
  });

  it("does not strafe when the random roll misses the STRAFE_CHANCE gate", () => {
    const state = new ChaseState();
    vi.spyOn(Math, "random").mockReturnValue(0.99); // above STRAFE_CHANCE
    const enemy = makeEnemy({ x: 5, y: 5 });
    const player = { x: 5 + GameConfig.ENEMY.STRAFE_DISTANCE - 1, y: 5 };
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    // Falls through to direct navigation instead — moves straight toward the player.
    expect(enemy.x).toBeGreaterThan(5);
  });

  it("increments stuckCounter when navigation fails, and unsticks after threshold", () => {
    const state = new ChaseState();
    vi.spyOn(Math, "random").mockReturnValue(0.99); // clears the strafe gate
    const boxed = [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
    ];
    const enemy = makeEnemy({
      x: 1.98,
      y: 1.98,
      stuckCounter: GameConfig.ENEMY.STUCK_THRESHOLD,
    });
    // South of the enemy, within LOSE_CHASE_DISTANCE, but every direct/steered
    // move from the trapped corner cell hits the surrounding wall ring.
    const player = { x: 1.98, y: 3.5 };
    state.execute(enemy, player, boxed, 0.016, []);
    expect(enemy.stuckCounter).toBe(0); // reset after the unstuck attempt
  });

  it("resets stuckCounter after a successful move", () => {
    const state = new ChaseState();
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const enemy = makeEnemy({ x: 1.5, y: 1.5, stuckCounter: 5 });
    const player = { x: 8, y: 1.5 };
    state.execute(enemy, player, OPEN_MAP, 0.016, []);
    expect(enemy.stuckCounter).toBe(0);
  });
});
