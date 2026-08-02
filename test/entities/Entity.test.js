import { describe, it, expect } from "vitest";
import { Entity } from "../../src/entities/Entity.js";

describe("Entity", () => {
  it("initializes position, angle, and health defaults", () => {
    const e = new Entity(3, 4);
    expect(e.x).toBe(3);
    expect(e.y).toBe(4);
    expect(e.angle).toBe(0);
    expect(e.health).toBe(0);
    expect(e.maxHealth).toBe(0);
  });

  it("isAlive() is false when health is 0", () => {
    const e = new Entity(0, 0);
    expect(e.isAlive()).toBe(false);
  });

  it("isAlive() is true once health is positive", () => {
    const e = new Entity(0, 0);
    e.health = 10;
    expect(e.isAlive()).toBe(true);
  });

  it("distanceTo() computes euclidean distance", () => {
    const e = new Entity(0, 0);
    expect(e.distanceTo(3, 4)).toBe(5);
  });

  it("angleTo() computes the angle toward a point", () => {
    const e = new Entity(0, 0);
    expect(e.angleTo(1, 0)).toBeCloseTo(0);
    expect(e.angleTo(0, 1)).toBeCloseTo(Math.PI / 2);
  });
});
