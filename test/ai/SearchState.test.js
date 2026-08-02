import { describe, it, expect, vi, afterEach } from "vitest";
import { SearchState } from "../../src/ai/SearchState.js";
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
    speed: 0.1,
    searchTarget: null,
    lastKnownPlayerPosition: null,
    setState: vi.fn(),
    ...overrides,
  };
}

describe("SearchState", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("has the name 'Search'", () => {
    expect(new SearchState().name).toBe("Search");
  });

  it("enter() uses the last known player position when available", () => {
    const state = new SearchState();
    const enemy = makeEnemy({ lastKnownPlayerPosition: { x: 3, y: 4 } });
    state.enter(enemy);
    expect(enemy.searchTarget).toEqual({ x: 3, y: 4 });
    // Cloned, not the same reference
    expect(enemy.searchTarget).not.toBe(enemy.lastKnownPlayerPosition);
  });

  it("enter() falls back to current position when no last-known position exists", () => {
    const state = new SearchState();
    const enemy = makeEnemy({
      x: 7,
      y: 8,
      lastKnownPlayerPosition: null,
      searchTarget: null,
    });
    state.enter(enemy);
    expect(enemy.searchTarget).toEqual({ x: 7, y: 8 });
  });

  it("enter() leaves an existing search target untouched if no last-known position", () => {
    const state = new SearchState();
    const enemy = makeEnemy({
      lastKnownPlayerPosition: null,
      searchTarget: { x: 1, y: 1 },
    });
    state.enter(enemy);
    expect(enemy.searchTarget).toEqual({ x: 1, y: 1 });
  });

  it("transitions to CHASE when the player becomes visible again", () => {
    const state = new SearchState();
    const enemy = makeEnemy({ searchTarget: { x: 15, y: 10 } });
    const player = { x: 11, y: 10 };
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.setState).toHaveBeenCalledWith(
      GameConfig.ENEMY.AI_STATES.CHASE,
    );
  });

  it("returns to PATROL once it arrives at the search target", () => {
    const state = new SearchState();
    const enemy = makeEnemy({ x: 10, y: 10, searchTarget: { x: 10.1, y: 10 } });
    const player = { x: 0.5, y: 0.5 };
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.searchTarget).toBeNull();
    expect(enemy.setState).toHaveBeenCalledWith(
      GameConfig.ENEMY.AI_STATES.PATROL,
    );
  });

  it("returns to PATROL when there is no search target at all", () => {
    const state = new SearchState();
    const enemy = makeEnemy({ searchTarget: null });
    const player = { x: 0.5, y: 0.5 };
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.setState).toHaveBeenCalledWith(
      GameConfig.ENEMY.AI_STATES.PATROL,
    );
  });

  it("moves toward a distant search target", () => {
    const state = new SearchState();
    const enemy = makeEnemy({ x: 5, y: 10, searchTarget: { x: 15, y: 10 } });
    const player = { x: 0.5, y: 0.5 };
    state.execute(enemy, player, OPEN_MAP, 0.016);
    expect(enemy.x).toBeGreaterThan(5);
  });

  it("picks a nearby waypoint when navigation is blocked", () => {
    const state = new SearchState();
    const boxed = [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
    ];
    const enemy = makeEnemy({
      x: 1.98,
      y: 1.98,
      searchTarget: { x: 50, y: 50 },
    });
    const player = { x: -50, y: -50 };
    state.execute(enemy, player, boxed, 0.016);
    expect(enemy.searchTarget).not.toEqual({ x: 50, y: 50 });
  });

  it("exit() clears the search target", () => {
    const state = new SearchState();
    const enemy = makeEnemy({ searchTarget: { x: 1, y: 1 } });
    state.exit(enemy);
    expect(enemy.searchTarget).toBeNull();
  });
});
