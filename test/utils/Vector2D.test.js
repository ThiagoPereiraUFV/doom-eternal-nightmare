import { describe, it, expect } from "vitest";
import { Vector2D } from "../../src/utils/Vector2D.js";

describe("Vector2D", () => {
  it("defaults to (0, 0)", () => {
    const v = new Vector2D();
    expect(v.x).toBe(0);
    expect(v.y).toBe(0);
  });

  it("constructs with given coordinates", () => {
    const v = new Vector2D(3, 4);
    expect(v.x).toBe(3);
    expect(v.y).toBe(4);
  });

  it("clone() returns an equal but distinct instance", () => {
    const v = new Vector2D(1, 2);
    const c = v.clone();
    expect(c).not.toBe(v);
    expect(c.x).toBe(1);
    expect(c.y).toBe(2);
    c.x = 99;
    expect(v.x).toBe(1);
  });

  it("add() mutates and returns this for chaining", () => {
    const v = new Vector2D(1, 1);
    const result = v.add(new Vector2D(2, 3));
    expect(result).toBe(v);
    expect(v.x).toBe(3);
    expect(v.y).toBe(4);
  });

  it("subtract() mutates and returns this", () => {
    const v = new Vector2D(5, 5);
    const result = v.subtract(new Vector2D(2, 1));
    expect(result).toBe(v);
    expect(v.x).toBe(3);
    expect(v.y).toBe(4);
  });

  it("multiply() scales both components", () => {
    const v = new Vector2D(2, -3);
    v.multiply(2);
    expect(v.x).toBe(4);
    expect(v.y).toBe(-6);
  });

  it("magnitude() computes vector length", () => {
    expect(new Vector2D(3, 4).magnitude()).toBe(5);
    expect(new Vector2D(0, 0).magnitude()).toBe(0);
  });

  it("normalize() scales to unit length", () => {
    const v = new Vector2D(3, 4);
    v.normalize();
    expect(v.magnitude()).toBeCloseTo(1);
    expect(v.x).toBeCloseTo(0.6);
    expect(v.y).toBeCloseTo(0.8);
  });

  it("normalize() on zero vector is a no-op (guards divide-by-zero)", () => {
    const v = new Vector2D(0, 0);
    v.normalize();
    expect(v.x).toBe(0);
    expect(v.y).toBe(0);
  });

  it("dot() computes the dot product", () => {
    expect(new Vector2D(1, 2).dot(new Vector2D(3, 4))).toBe(11);
  });

  it("distanceTo() computes distance between two vectors", () => {
    expect(new Vector2D(0, 0).distanceTo(new Vector2D(3, 4))).toBe(5);
  });

  it("angle() computes the vector's angle in radians", () => {
    expect(new Vector2D(1, 0).angle()).toBeCloseTo(0);
    expect(new Vector2D(0, 1).angle()).toBeCloseTo(Math.PI / 2);
  });

  it("fromAngle() creates a vector from angle and magnitude", () => {
    const v = Vector2D.fromAngle(0, 5);
    expect(v.x).toBeCloseTo(5);
    expect(v.y).toBeCloseTo(0);
  });

  it("fromAngle() defaults to magnitude 1", () => {
    const v = Vector2D.fromAngle(0);
    expect(v.x).toBeCloseTo(1);
  });

  it("lerp() interpolates between two vectors", () => {
    const v1 = new Vector2D(0, 0);
    const v2 = new Vector2D(10, 20);
    const mid = Vector2D.lerp(v1, v2, 0.5);
    expect(mid.x).toBe(5);
    expect(mid.y).toBe(10);
    // Does not mutate inputs
    expect(v1.x).toBe(0);
    expect(v2.x).toBe(10);
  });

  it("lerp() at t=0 and t=1 returns endpoints", () => {
    const v1 = new Vector2D(1, 1);
    const v2 = new Vector2D(5, 5);
    expect(Vector2D.lerp(v1, v2, 0)).toEqual({ x: 1, y: 1 });
    expect(Vector2D.lerp(v1, v2, 1)).toEqual({ x: 5, y: 5 });
  });
});
