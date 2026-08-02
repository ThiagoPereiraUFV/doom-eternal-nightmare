import { describe, it, expect, vi } from "vitest";
import { EventManager } from "../../src/managers/EventManager.js";

describe("EventManager", () => {
  it("invokes subscribed callbacks with emitted arguments", () => {
    const em = new EventManager();
    const cb = vi.fn();
    em.on("kill", cb);
    em.emit("kill", "zombie", 42);
    expect(cb).toHaveBeenCalledWith("zombie", 42);
  });

  it("supports multiple subscribers for the same event", () => {
    const em = new EventManager();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    em.on("hit", cb1);
    em.on("hit", cb2);
    em.emit("hit");
    expect(cb1).toHaveBeenCalledTimes(1);
    expect(cb2).toHaveBeenCalledTimes(1);
  });

  it("emit() on an event with no subscribers is a no-op", () => {
    const em = new EventManager();
    expect(() => em.emit("nothing")).not.toThrow();
  });

  it("on() returns an unsubscribe function", () => {
    const em = new EventManager();
    const cb = vi.fn();
    const unsubscribe = em.on("x", cb);
    unsubscribe();
    em.emit("x");
    expect(cb).not.toHaveBeenCalled();
  });

  it("off() removes only the targeted callback", () => {
    const em = new EventManager();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    em.on("x", cb1);
    em.on("x", cb2);
    em.off("x", cb1);
    em.emit("x");
    expect(cb1).not.toHaveBeenCalled();
    expect(cb2).toHaveBeenCalledTimes(1);
  });

  it("off() on an unregistered event name is a no-op", () => {
    const em = new EventManager();
    expect(() => em.off("nope", () => {})).not.toThrow();
  });

  it("off() with a callback not in the list is a no-op", () => {
    const em = new EventManager();
    em.on("x", () => {});
    expect(() => em.off("x", () => {})).not.toThrow();
  });

  it("cleans up the event bucket once its last callback is removed", () => {
    const em = new EventManager();
    const cb = vi.fn();
    em.on("x", cb);
    em.off("x", cb);
    // Internal map no longer holds a (now-empty) array for "x".
    expect(em._events.has("x")).toBe(false);
  });

  it("swallows errors thrown by a callback and still calls the rest", () => {
    const em = new EventManager();
    const good = vi.fn();
    em.on("x", () => {
      throw new Error("boom");
    });
    em.on("x", good);
    expect(() => em.emit("x")).not.toThrow();
    expect(good).toHaveBeenCalledTimes(1);
  });
});
