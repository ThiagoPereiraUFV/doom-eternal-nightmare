/**
 * Gamepad Input Manager
 * Polls the first connected gamepad (the Gamepad API has no input events) and
 * exposes stick/trigger state, emitting "gamepadbutton" / "gamepadbuttonup"
 * on each press / release so menus work even before the game loop runs.
 */

import { GameConfig } from "../config/GameConfig.js";
import {
  STANDARD_BUTTONS,
  applyRadialDeadzone,
  newlyPressed,
} from "./gamepadMapping.js";

// Standard mapping axes: left stick 0/1, right stick 2/3 (+y is down).
const AXES = { leftX: 0, leftY: 1, rightX: 2, rightY: 3 };
const TRIGGERS = new Set(["lt", "rt"]);

export class GamepadInputManager {
  constructor(eventManager) {
    this.eventManager = eventManager;
    this._buttons = {};
    this._axes = [0, 0, 0, 0];
    this._polling = false;

    window.addEventListener("gamepadconnected", () => this._startPolling());
    window.addEventListener("gamepaddisconnected", () => {
      if (!this._activePad()) {
        this._reset();
      }
    });
  }

  isConnected() {
    return this._polling;
  }

  /** @param {keyof typeof STANDARD_BUTTONS} name */
  isPressed(name) {
    return !!this._buttons[name];
  }

  /** Left stick as { forward, strafe } in -1..1. */
  getMovement() {
    const { x, y } = this._stick(AXES.leftX, AXES.leftY);
    return { forward: -y, strafe: x };
  }

  /** Right stick as { x, y } in -1..1 (+y is down). */
  getLook() {
    return this._stick(AXES.rightX, AXES.rightY);
  }

  _stick(xAxis, yAxis) {
    return applyRadialDeadzone(
      this._axes[xAxis] ?? 0,
      this._axes[yAxis] ?? 0,
      GameConfig.INPUT.GAMEPAD_DEADZONE,
    );
  }

  /** First connected pad, preferring one the browser maps to the standard layout. */
  _activePad() {
    const pads = [...(navigator.getGamepads?.() ?? [])].filter(Boolean);
    return pads.find((p) => p.mapping === "standard") ?? pads[0] ?? null;
  }

  _startPolling() {
    if (this._polling) {
      return;
    }
    this._polling = true;
    document.body.classList.add("gamepad-connected");
    const poll = () => {
      if (!this._polling) {
        return;
      }
      this._read();
      requestAnimationFrame(poll);
    };
    poll();
  }

  _read() {
    const pad = this._activePad();
    if (!pad) {
      return;
    }
    const threshold = GameConfig.INPUT.GAMEPAD_TRIGGER_THRESHOLD;
    const current = {};
    for (const [name, index] of Object.entries(STANDARD_BUTTONS)) {
      const button = pad.buttons[index];
      current[name] = TRIGGERS.has(name)
        ? (button?.value ?? 0) > threshold
        : !!button?.pressed;
    }
    const pressed = newlyPressed(this._buttons, current);
    const released = newlyPressed(current, this._buttons);
    this._buttons = current;
    this._axes = [...pad.axes];
    for (const name of pressed) {
      this.eventManager.emit("gamepadbutton", name);
    }
    for (const name of released) {
      this.eventManager.emit("gamepadbuttonup", name);
    }
  }

  _reset() {
    this._polling = false;
    this._buttons = {};
    this._axes = [0, 0, 0, 0];
    document.body.classList.remove("gamepad-connected");
  }
}

export default GamepadInputManager;
