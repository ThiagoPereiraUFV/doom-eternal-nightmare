import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

class FakeImage {
  set src(_value) {
    Promise.resolve().then(() => this.onload?.());
  }
}

describe("sprites.js (classic script)", () => {
  it("populates window.SVGSprites with the expected categories", async () => {
    await import("../../src/data/sprites.js");
    expect(window.SVGSprites).toBeDefined();
    expect(window.SVGSprites.walls).toBeTypeOf("object");
    expect(window.SVGSprites.enemies).toBeTypeOf("object");
    expect(window.SVGSprites.weapons).toBeTypeOf("object");
  });

  it("every sprite entry is an SVG string", async () => {
    await import("../../src/data/sprites.js");
    for (const category of Object.values(window.SVGSprites)) {
      for (const svg of Object.values(category)) {
        expect(svg).toContain("<svg");
      }
    }
  });

  describe("window.preloadSprites (legacy helper)", () => {
    let originalImage;

    beforeEach(() => {
      originalImage = window.Image;
      window.Image = FakeImage;
    });

    afterEach(() => {
      window.Image = originalImage;
    });

    it("loads every enemy/weapon/wall sprite and reports progress", async () => {
      await import("../../src/data/sprites.js");
      const onProgress = vi.fn();
      await window.preloadSprites(onProgress);
      expect(onProgress).toHaveBeenCalled();
      const lastCall = onProgress.mock.calls.at(-1);
      expect(lastCall[0]).toBeCloseTo(80, 0);
    });

    it("works without a progress callback", async () => {
      await import("../../src/data/sprites.js");
      await expect(window.preloadSprites()).resolves.toBeUndefined();
    });
  });
});
