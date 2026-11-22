import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { ResourceManager } from "../../src/managers/ResourceManager.js";

class FakeImage {
  set src(_value) {
    // Simulate async image decode succeeding on the next microtask.
    Promise.resolve().then(() => {
      this.width = 32;
      this.height = 32;
      this.onload?.();
    });
  }
}

describe("ResourceManager", () => {
  let originalImage;

  beforeEach(() => {
    ResourceManager._instance = null;
    originalImage = window.Image;
    window.Image = FakeImage;
    window.SVGSprites = {
      walls: { concrete: "<svg></svg>" },
      enemies: { zombie: "<svg></svg>" },
      weapons: { pistol: "<svg></svg>" },
    };
  });

  afterEach(() => {
    window.Image = originalImage;
    delete window.SVGSprites;
  });

  it("is a singleton", () => {
    const a = new ResourceManager();
    const b = new ResourceManager();
    expect(a).toBe(b);
    expect(ResourceManager.getInstance()).toBe(a);
  });

  it("getInstance() lazily constructs the instance when none exists yet", () => {
    const rm = ResourceManager.getInstance();
    expect(rm).toBeInstanceOf(ResourceManager);
    expect(ResourceManager.getInstance()).toBe(rm);
  });

  it("starts unloaded with empty sprite buckets", () => {
    const rm = new ResourceManager();
    expect(rm.isLoaded()).toBe(false);
    expect(rm.getSprite("walls", "concrete")).toBeNull();
  });

  it("loadResources() loads every category and reports completion", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const rm = new ResourceManager();
    const progress = vi.fn();

    const promise = rm.loadResources(progress);
    await vi.runAllTimersAsync();
    await promise;

    expect(rm.isLoaded()).toBe(true);
    expect(rm.getSprite("walls", "concrete")).toEqual({
      img: expect.any(FakeImage),
      width: 32,
      height: 32,
    });
    expect(rm.getSprite("enemies", "zombie")).not.toBeNull();
    expect(rm.getSprite("weapons", "pistol")).not.toBeNull();
    expect(progress).toHaveBeenCalledWith(100, "Ready!");
    vi.useRealTimers();
  });

  it("getSprite() returns null for unknown category/name", () => {
    const rm = new ResourceManager();
    expect(rm.getSprite("walls", "does-not-exist")).toBeNull();
    expect(rm.getSprite("does-not-exist", "foo")).toBeNull();
  });

  it("getWallPattern() returns null before patterns exist", () => {
    const rm = new ResourceManager();
    expect(rm.getWallPattern(1)).toBeNull();
  });

  it("loadResources() rejects when a sprite image fails to load", async () => {
    class FailingImage {
      set src(_value) {
        Promise.resolve().then(() => this.onerror?.());
      }
    }
    window.Image = FailingImage;

    const rm = new ResourceManager();
    await expect(rm.loadResources()).rejects.toThrow(/Failed to load sprite/);
    expect(rm.isLoaded()).toBe(false);
  });
});
