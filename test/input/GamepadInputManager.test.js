import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GamepadInputManager } from "../../src/input/GamepadInputManager.js";
import { STANDARD_BUTTONS } from "../../src/input/gamepadMapping.js";

function makePad(overrides = {}) {
  return {
    mapping: "standard",
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    ...overrides,
  };
}

describe("GamepadInputManager", () => {
  let pads, frames, events, manager, handlers;

  const press = (pad, name, on = true) => {
    const button = pad.buttons[STANDARD_BUTTONS[name]];
    button.pressed = on;
    button.value = on ? 1 : 0;
  };
  // Each manager's own window handlers, invoked directly: dispatching real
  // events would also wake managers left over from earlier tests.
  const connect = () => handlers.gamepadconnected();
  const disconnect = () => handlers.gamepaddisconnected();

  beforeEach(() => {
    pads = [makePad()];
    frames = [];
    navigator.getGamepads = () => pads;
    vi.stubGlobal("requestAnimationFrame", (cb) => frames.push(cb));
    events = { emit: vi.fn() };
    handlers = {};
    const listen = vi
      .spyOn(window, "addEventListener")
      .mockImplementation((type, fn) => {
        handlers[type] = fn;
      });
    manager = new GamepadInputManager(events);
    listen.mockRestore();
  });

  afterEach(() => {
    manager._reset();
    vi.unstubAllGlobals();
    delete navigator.getGamepads;
  });

  it("starts idle until a gamepad connects", () => {
    expect(manager.isConnected()).toBe(false);
    expect(manager.isPressed("a")).toBe(false);
    expect(manager.getMovement()).toEqual({ forward: -0, strafe: 0 });
  });

  it("starts polling and flags the page when a pad connects", () => {
    connect();
    expect(manager.isConnected()).toBe(true);
    expect(document.body.classList.contains("gamepad-connected")).toBe(true);
    expect(frames).toHaveLength(1);
  });

  it("does not start a second polling loop on a second connect", () => {
    connect();
    connect();
    expect(frames).toHaveLength(1);
  });

  it("keeps polling every frame and stops once reset", () => {
    connect();
    frames.shift()();
    expect(frames).toHaveLength(1);
    manager._reset();
    frames.shift()();
    expect(frames).toHaveLength(0);
  });

  it("emits a press once, then a release", () => {
    connect();
    press(pads[0], "a");
    manager._read();
    manager._read(); // held: no repeat
    expect(events.emit.mock.calls).toEqual([["gamepadbutton", "a"]]);
    expect(manager.isPressed("a")).toBe(true);

    press(pads[0], "a", false);
    manager._read();
    expect(events.emit).toHaveBeenLastCalledWith("gamepadbuttonup", "a");
  });

  it("treats analog triggers as pressed past the threshold only", () => {
    connect();
    pads[0].buttons[STANDARD_BUTTONS.rt] = { pressed: true, value: 0.3 };
    manager._read();
    expect(manager.isPressed("rt")).toBe(false);
    pads[0].buttons[STANDARD_BUTTONS.rt] = { pressed: true, value: 0.8 };
    manager._read();
    expect(manager.isPressed("rt")).toBe(true);
  });

  it("tolerates pads that report fewer buttons", () => {
    pads = [makePad({ buttons: [] })];
    connect();
    expect(() => manager._read()).not.toThrow();
    expect(manager.isPressed("rt")).toBe(false);
  });

  it("maps the left stick to movement (up is forward) with a dead zone", () => {
    connect();
    pads[0].axes = [1, -1, 0, 0];
    manager._read();
    const move = manager.getMovement();
    expect(move.forward).toBeCloseTo(Math.SQRT1_2);
    expect(move.strafe).toBeCloseTo(Math.SQRT1_2);

    pads[0].axes = [0.05, 0.05, 0, 0];
    manager._read();
    expect(manager.getMovement()).toEqual({ forward: -0, strafe: 0 });
  });

  it("reports the right stick as look input", () => {
    connect();
    pads[0].axes = [0, 0, 1, 0];
    manager._read();
    expect(manager.getLook().x).toBeCloseTo(1);
  });

  it("prefers a pad with the standard mapping", () => {
    const odd = makePad({ mapping: "" });
    const standard = makePad();
    press(standard, "x");
    pads = [null, odd, standard];
    connect();
    manager._read();
    expect(manager.isPressed("x")).toBe(true);
  });

  it("falls back to a non-standard pad when that's all there is", () => {
    const odd = makePad({ mapping: "" });
    press(odd, "b");
    pads = [odd];
    connect();
    manager._read();
    expect(manager.isPressed("b")).toBe(true);
  });

  it("ignores frames where no pad is available", () => {
    connect();
    pads = [];
    expect(() => manager._read()).not.toThrow();
  });

  it("keeps running while another pad remains connected", () => {
    connect();
    disconnect();
    expect(manager.isConnected()).toBe(true);
  });

  it("resets when the last pad disconnects", () => {
    connect();
    press(pads[0], "a");
    manager._read();
    pads = [];
    disconnect();
    expect(manager.isConnected()).toBe(false);
    expect(manager.isPressed("a")).toBe(false);
    expect(document.body.classList.contains("gamepad-connected")).toBe(false);
  });

  it("copes with browsers that lack the Gamepad API", () => {
    delete navigator.getGamepads;
    navigator.getGamepads = undefined;
    connect();
    expect(() => manager._read()).not.toThrow();
  });
});
