import { describe, it, expect, vi, beforeEach } from "vitest";
import { InputManager } from "../../src/input/InputManager.js";

function makeCanvas() {
  const canvas = document.createElement("canvas");
  return canvas;
}

describe("InputManager", () => {
  let canvas, eventManager, im;

  beforeEach(() => {
    canvas = makeCanvas();
    eventManager = { emit: vi.fn() };
    im = new InputManager(canvas, eventManager);
  });

  it("tracks key state and emits keydown/keyup", () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "W" }));
    expect(im.isKeyPressed("w")).toBe(true);
    expect(eventManager.emit).toHaveBeenCalledWith("keydown", "W");

    window.dispatchEvent(new KeyboardEvent("keyup", { key: "W" }));
    expect(im.isKeyPressed("w")).toBe(false);
    expect(eventManager.emit).toHaveBeenCalledWith("keyup", "W");
  });

  it("isKeyPressed() is case-insensitive and false for unseen keys", () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(im.isKeyPressed("A")).toBe(true);
    expect(im.isKeyPressed("z")).toBe(false);
  });

  it("tracks left mouse button down/up on the canvas", () => {
    canvas.dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
    expect(im.isMouseButtonPressed("left")).toBe(true);
    expect(eventManager.emit).toHaveBeenCalledWith("mousedown", "left");

    canvas.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
    expect(im.isMouseButtonPressed("left")).toBe(false);
    expect(eventManager.emit).toHaveBeenCalledWith("mouseup", "left");
  });

  it("tracks right mouse button down/up on the canvas", () => {
    canvas.dispatchEvent(new MouseEvent("mousedown", { button: 2 }));
    expect(im.isMouseButtonPressed("right")).toBe(true);
    expect(eventManager.emit).toHaveBeenCalledWith("mousedown", "right");

    canvas.dispatchEvent(new MouseEvent("mouseup", { button: 2 }));
    expect(im.isMouseButtonPressed("right")).toBe(false);
    expect(eventManager.emit).toHaveBeenCalledWith("mouseup", "right");
  });

  it("ignores middle-click (button 1)", () => {
    canvas.dispatchEvent(new MouseEvent("mousedown", { button: 1 }));
    expect(eventManager.emit).not.toHaveBeenCalledWith(
      "mousedown",
      expect.anything(),
    );
  });

  it("prevents the context menu on right-click", () => {
    const evt = new MouseEvent("contextmenu", { cancelable: true });
    canvas.dispatchEvent(evt);
    expect(evt.defaultPrevented).toBe(true);
  });
});
