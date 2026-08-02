import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { BotBehavior } from "../../src/ai/BotBehavior.js";
import { GameConfig } from "../../src/config/GameConfig.js";

class ConcreteBot extends BotBehavior {
  constructor() {
    super("concrete-bot");
  }
  execute() {}
}

const OPEN_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1],
];

function makeBot(overrides = {}) {
  return {
    x: 2,
    y: 1.5,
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

function makeEnemy(overrides = {}) {
  return {
    x: 5,
    y: 1.5,
    isDead: false,
    takeDamage: vi.fn(),
    ...overrides,
  };
}

describe("BotBehavior", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("cannot be instantiated directly", () => {
    expect(() => new BotBehavior("x")).toThrow(/abstract/);
  });

  it("base execute() throws (must be overridden)", () => {
    expect(() =>
      BotBehavior.prototype.execute.call(new ConcreteBot(), {}, {}, [], [], 0),
    ).toThrow(/must be implemented/);
  });

  describe("_findTarget", () => {
    it("finds the nearest visible living enemy within range", () => {
      const bb = new ConcreteBot();
      const bot = makeBot();
      const near = makeEnemy({ x: 3, y: 1.5 });
      const far = makeEnemy({ x: 6, y: 1.5 });
      const target = bb._findTarget(bot, [far, near], OPEN_MAP, 10);
      expect(target).toBe(near);
    });

    it("skips dead enemies", () => {
      const bb = new ConcreteBot();
      const bot = makeBot();
      const dead = makeEnemy({ x: 3, y: 1.5, isDead: true });
      const target = bb._findTarget(bot, [dead], OPEN_MAP, 10);
      expect(target).toBeNull();
    });

    it("ignores enemies outside range", () => {
      const bb = new ConcreteBot();
      const bot = makeBot();
      const enemy = makeEnemy({ x: 3, y: 1.5 });
      const target = bb._findTarget(bot, [enemy], OPEN_MAP, 0.5);
      expect(target).toBeNull();
    });

    it("returns null when no enemies given", () => {
      const bb = new ConcreteBot();
      const bot = makeBot();
      expect(bb._findTarget(bot, [], OPEN_MAP, 10)).toBeNull();
    });
  });

  describe("_tryAttack", () => {
    it("selects a weapon profile by distance and applies damage", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ lastAttackTime: 0 });
      const enemy = makeEnemy({ x: bot.x + 2, y: bot.y }); // within shotgun range (3.5)
      const fired = bb._tryAttack(bot, enemy);
      expect(fired).toBe(true);
      expect(bot.weaponType).toBe("shotgun");
      expect(enemy.takeDamage).toHaveBeenCalledWith(40, bot.eventManager, {
        x: bot.x,
        y: bot.y,
      });
      expect(bot.audioSystem.playSound).toHaveBeenCalledWith("shoot");
    });

    it("picks the sniper profile for far targets", () => {
      const bb = new ConcreteBot();
      const bot = makeBot();
      const enemy = makeEnemy({ x: bot.x + 50, y: bot.y });
      bb._tryAttack(bot, enemy);
      expect(bot.weaponType).toBe("sniper");
    });

    it("respects the weapon cooldown", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ lastAttackTime: Date.now() });
      const enemy = makeEnemy({ x: bot.x + 2, y: bot.y });
      const fired = bb._tryAttack(bot, enemy);
      expect(fired).toBe(false);
      expect(enemy.takeDamage).not.toHaveBeenCalled();
    });

    it("fires again once the cooldown elapses", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ lastAttackTime: Date.now() });
      const enemy = makeEnemy({ x: bot.x + 2, y: bot.y });
      expect(bb._tryAttack(bot, enemy)).toBe(false);
      vi.advanceTimersByTime(1000);
      expect(bb._tryAttack(bot, enemy)).toBe(true);
    });

    it("works without an audioSystem attached", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ audioSystem: null });
      const enemy = makeEnemy({ x: bot.x + 2, y: bot.y });
      expect(() => bb._tryAttack(bot, enemy)).not.toThrow();
    });
  });

  describe("_engageTarget", () => {
    const { COMBAT_DISTANCE, ENGAGE_BUFFER } = GameConfig.BOT;

    it("backs away when closer than the standoff distance", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ x: 3, y: 1.5 });
      const enemy = makeEnemy({ x: 3.5, y: 1.5 }); // very close
      bb._engageTarget(bot, enemy, OPEN_MAP);
      expect(bot.x).toBeLessThan(3);
    });

    it("closes the distance when farther than combat range + buffer", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ x: 1.5, y: 1.5 });
      const enemy = makeEnemy({
        x: 1.5 + COMBAT_DISTANCE + ENGAGE_BUFFER + 1,
        y: 1.5,
      });
      const startX = bot.x;
      bb._engageTarget(bot, enemy, OPEN_MAP);
      expect(bot.x).toBeGreaterThan(startX);
    });

    it("holds position and faces the target within the sweet spot", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ x: 1.5, y: 1.5 });
      const enemy = makeEnemy({ x: 1.5 + COMBAT_DISTANCE + 0.1, y: 1.5 });
      const startX = bot.x;
      const startY = bot.y;
      bb._engageTarget(bot, enemy, OPEN_MAP);
      expect(bot.x).toBe(startX);
      expect(bot.y).toBe(startY);
      expect(bot.angle).toBeCloseTo(0);
    });

    it("does not move backward into a wall", () => {
      const bb = new ConcreteBot();
      const bot = makeBot({ x: 1.4, y: 1.5 }); // right against west wall
      const enemy = makeEnemy({ x: 1.6, y: 1.5 });
      bb._engageTarget(bot, enemy, OPEN_MAP);
      expect(bot.x).toBeGreaterThanOrEqual(1);
    });
  });
});
