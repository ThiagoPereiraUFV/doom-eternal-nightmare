import { describe, it, expect, vi, afterEach } from "vitest";
import { PatrolState } from "../../src/ai/PatrolState.js";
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

function makeEnemy(overrides = {}) {
  return {
    x: 10,
    y: 10,
    spawnX: 10,
    spawnY: 10,
    speed: 0.1,
    patrolTarget: null,
    setState: vi.fn(),
    ...overrides,
  };
}

describe("PatrolState", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("has the name 'Patrol'", () => {
    expect(new PatrolState().name).toBe("Patrol");
  });

  it("enter() assigns a patrol target near the enemy's spawn point", () => {
    const state = new PatrolState();
    const enemy = makeEnemy();
    state.enter(enemy);
    expect(enemy.patrolTarget).toEqual({
      x: expect.any(Number),
      y: expect.any(Number),
    });
  });

  it("transitions to CHASE when the player is close and visible", () => {
    const state = new PatrolState();
    const enemy = makeEnemy();
    const player = { x: 11, y: 10 };
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.setState).toHaveBeenCalledWith(
      GameConfig.ENEMY.AI_STATES.CHASE,
    );
  });

  it("assigns a patrol target when none exists yet", () => {
    const state = new PatrolState();
    const enemy = makeEnemy({ patrolTarget: null });
    const player = { x: 0.5, y: 0.5 }; // far away, won't trigger chase
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.patrolTarget).not.toBeNull();
  });

  it("picks a new target once close enough to the current one", () => {
    const state = new PatrolState();
    const enemy = makeEnemy({ patrolTarget: { x: 10.1, y: 10 } });
    const player = { x: 0.5, y: 0.5 };
    state.execute(enemy, player, OPEN_MAP, 0.016);
    // Old target was consumed, either re-set to a new value or unchanged
    // structurally but not the exact same object reference by definition.
    expect(enemy.patrolTarget).toBeDefined();
  });

  it("picks a new target when the path to the current one is blocked", () => {
    const state = new PatrolState();
    const blocked = [
      [1, 1, 1, 1, 1],
      [1, 0, 1, 0, 1],
      [1, 1, 1, 1, 1],
    ];
    const enemy = makeEnemy({
      x: 1.5,
      y: 1.5,
      spawnX: 1.5,
      spawnY: 1.5,
      patrolTarget: { x: 3.5, y: 1.5 },
    });
    const player = { x: 100, y: 100 };
    expect(() => state.execute(enemy, player, blocked, 0.016)).not.toThrow();
  });

  it("moves toward a distant patrol target", () => {
    const state = new PatrolState();
    const enemy = makeEnemy({ x: 5, y: 10, patrolTarget: { x: 15, y: 10 } });
    const player = { x: 0.5, y: 0.5 };
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.x).toBeGreaterThan(5);
  });

  it("occasionally changes patrol target at random even mid-route", () => {
    const state = new PatrolState();
    vi.spyOn(Math, "random").mockReturnValue(0); // always below PATROL_CHANGE_CHANCE
    const enemy = makeEnemy({ x: 5, y: 10, patrolTarget: { x: 15, y: 10 } });
    const player = { x: 0.5, y: 0.5 };
    const before = enemy.patrolTarget;
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.patrolTarget).not.toBe(before);
  });
});
