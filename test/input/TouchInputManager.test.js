import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { TouchInputManager } from "../../src/input/TouchInputManager.js";

function setupDom() {
  document.body.innerHTML = `
    <div id="touchControls">
      <div id="touchJoystick">
        <div id="joystickStick"></div>
      </div>
      <div id="touchLookArea"></div>
      <div id="touch-fire"></div>
    </div>
  `;
}

function fakeTouchEvent(type, touches, changedTouches = touches) {
  const evt = new Event(type, { cancelable: true });
  evt.touches = touches;
  evt.changedTouches = changedTouches;
  return evt;
}

describe("TouchInputManager", () => {
  let eventManager, tim;

  beforeEach(() => {
    setupDom();
    eventManager = { emit: vi.fn() };
    // getBoundingClientRect is not implemented meaningfully by jsdom; stub it.
    const joystick = document.getElementById("touchJoystick");
    joystick.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 100,
      height: 100,
    });
    tim = new TouchInputManager(eventManager);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("warns but does not throw when expected DOM elements are missing", () => {
    document.body.innerHTML = "";
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => new TouchInputManager(eventManager)).not.toThrow();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("enable()/disable() toggle the 'active' class", () => {
    tim.enable();
    expect(tim.touchControls.classList.contains("active")).toBe(true);
    tim.disable();
    expect(tim.touchControls.classList.contains("active")).toBe(false);
  });

  it("disable() resets in-progress joystick/look state", () => {
    tim.joystick.active = true;
    tim.joystick.deltaX = 0.5;
    tim.lookArea.active = true;
    tim.disable();
    expect(tim.joystick.active).toBe(false);
    expect(tim.joystick.deltaX).toBe(0);
    expect(tim.lookArea.active).toBe(false);
  });

  describe("joystick", () => {
    it("computes normalized deltaX/deltaY from a drag", () => {
      const joystick = document.getElementById("touchJoystick");
      joystick.dispatchEvent(
        fakeTouchEvent("touchstart", [{ clientX: 50, clientY: 50 }]),
      );
      // Joystick center is (50,50) per the stubbed rect; drag to (100,50) => +50px right.
      joystick.dispatchEvent(
        fakeTouchEvent("touchmove", [{ clientX: 100, clientY: 50 }]),
      );

      const movement = tim.getMovement();
      expect(movement.strafe).toBeCloseTo(1); // clamped to max distance (50px)
      expect(movement.forward).toBeCloseTo(0);
    });

    it("touchmove before touchstart is a no-op", () => {
      const joystick = document.getElementById("touchJoystick");
      expect(() =>
        joystick.dispatchEvent(
          fakeTouchEvent("touchmove", [{ clientX: 10, clientY: 10 }]),
        ),
      ).not.toThrow();
      expect(tim.joystick.active).toBe(false);
    });

    it("touchend/touchcancel resets joystick delta and stick position", () => {
      const joystick = document.getElementById("touchJoystick");
      joystick.dispatchEvent(
        fakeTouchEvent("touchstart", [{ clientX: 100, clientY: 50 }]),
      );
      joystick.dispatchEvent(fakeTouchEvent("touchend", []));
      expect(tim.joystick.active).toBe(false);
      expect(tim.joystick.deltaX).toBe(0);
      expect(tim.joystickStick.style.left).toBe("25%");
    });

    it("touchcancel also resets joystick state", () => {
      const joystick = document.getElementById("touchJoystick");
      joystick.dispatchEvent(
        fakeTouchEvent("touchstart", [{ clientX: 100, clientY: 50 }]),
      );
      joystick.dispatchEvent(fakeTouchEvent("touchcancel", []));
      expect(tim.joystick.active).toBe(false);
    });
  });

  describe("look area", () => {
    it("accumulates a look delta between touchmove calls and consumes it on read", () => {
      const lookArea = document.getElementById("touchLookArea");
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchstart",
          [],
          [{ identifier: 1, clientX: 100, clientY: 100 }],
        ),
      );
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchmove",
          [],
          [{ identifier: 1, clientX: 110, clientY: 90 }],
        ),
      );

      const delta = tim.getLookDelta();
      expect(delta.x).toBe(10);
      expect(delta.y).toBe(-10);

      // Delta is consumed after reading.
      const second = tim.getLookDelta();
      expect(second).toEqual({ x: 0, y: 0 });
    });

    it("ignores a second concurrent touchstart while already tracking one", () => {
      const lookArea = document.getElementById("touchLookArea");
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchstart",
          [],
          [{ identifier: 1, clientX: 0, clientY: 0 }],
        ),
      );
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchstart",
          [],
          [{ identifier: 2, clientX: 50, clientY: 50 }],
        ),
      );
      expect(tim.lookArea.touchId).toBe(1);
    });

    it("touchmove ignores touches that don't match the tracked identifier", () => {
      const lookArea = document.getElementById("touchLookArea");
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchstart",
          [],
          [{ identifier: 1, clientX: 0, clientY: 0 }],
        ),
      );
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchmove",
          [],
          [{ identifier: 99, clientX: 500, clientY: 500 }],
        ),
      );
      expect(tim.getLookDelta()).toEqual({ x: 0, y: 0 });
    });

    it("touchmove is a no-op while not active", () => {
      const lookArea = document.getElementById("touchLookArea");
      expect(() =>
        lookArea.dispatchEvent(
          fakeTouchEvent(
            "touchmove",
            [],
            [{ identifier: 1, clientX: 500, clientY: 500 }],
          ),
        ),
      ).not.toThrow();
    });

    it("touchend deactivates only when the matching identifier ends", () => {
      const lookArea = document.getElementById("touchLookArea");
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchstart",
          [],
          [{ identifier: 1, clientX: 0, clientY: 0 }],
        ),
      );
      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchend",
          [],
          [{ identifier: 99, clientX: 0, clientY: 0 }],
        ),
      );
      expect(tim.lookArea.active).toBe(true);

      lookArea.dispatchEvent(
        fakeTouchEvent(
          "touchend",
          [],
          [{ identifier: 1, clientX: 0, clientY: 0 }],
        ),
      );
      expect(tim.lookArea.active).toBe(false);
    });

    it("the fire button also drives look tracking while pressed", () => {
      const fireButton = document.getElementById("touch-fire");
      fireButton.dispatchEvent(
        fakeTouchEvent(
          "touchstart",
          [],
          [{ identifier: 5, clientX: 20, clientY: 20 }],
        ),
      );
      fireButton.dispatchEvent(
        fakeTouchEvent(
          "touchmove",
          [],
          [{ identifier: 5, clientX: 25, clientY: 15 }],
        ),
      );
      const delta = tim.getLookDelta();
      expect(delta.x).toBe(5);
      expect(delta.y).toBe(-5);
    });
  });

  describe("getMovement / getLookDelta defaults", () => {
    it("returns zeroed movement before any joystick interaction", () => {
      expect(tim.getMovement()).toEqual({ forward: -0, strafe: 0 });
    });

    it("returns zeroed look delta before any look interaction", () => {
      expect(tim.getLookDelta()).toEqual({ x: 0, y: 0 });
    });
  });
});
