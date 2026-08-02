import { describe, it, expect } from "vitest";
import { AIBehavior } from "../../src/ai/AIBehavior.js";
import { GameConfig } from "../../src/config/GameConfig.js";

class ConcreteAI extends AIBehavior {
  constructor() {
    super("concrete-ai");
  }
  execute() {}
}

const OPEN_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1],
];

describe("AIBehavior", () => {
  it("cannot be instantiated directly", () => {
    expect(() => new AIBehavior("x")).toThrow(/abstract/);
  });

  it("base execute() throws (must be overridden)", () => {
    expect(() =>
      AIBehavior.prototype.execute.call(new ConcreteAI(), {}, {}, [], 0, []),
    ).toThrow(/must be implemented/);
  });

  describe("_checkTransitionToChase", () => {
    it("switches to CHASE and returns true when player is close and visible", () => {
      const ai = new ConcreteAI();
      const enemy = { x: 2, y: 1.5, setState: (s) => (enemy.currentState = s) };
      const player = { x: 3, y: 1.5 };
      const result = ai._checkTransitionToChase(enemy, player, OPEN_MAP);
      expect(result).toBe(true);
      expect(enemy.currentState).toBe(GameConfig.ENEMY.AI_STATES.CHASE);
    });

    it("returns false when player is out of chase distance", () => {
      const ai = new ConcreteAI();
      const enemy = { x: 1.5, y: 1.5, setState: () => {} };
      const player = {
        x: enemy.x + GameConfig.ENEMY.CHASE_DISTANCE + 5,
        y: 1.5,
      };
      const result = ai._checkTransitionToChase(enemy, player, OPEN_MAP);
      expect(result).toBe(false);
    });

    it("returns false when path to player is blocked", () => {
      const ai = new ConcreteAI();
      const map = [
        [1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1],
        [1, 1, 1, 1, 1],
      ];
      const enemy = { x: 1.5, y: 1.5, setState: () => {} };
      const player = { x: 3.5, y: 1.5 };
      const result = ai._checkTransitionToChase(enemy, player, map);
      expect(result).toBe(false);
    });
  });
});
