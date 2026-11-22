import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  GameStateManager,
  GameStates,
} from "../../src/managers/GameStateManager.js";

describe("GameStateManager", () => {
  beforeEach(() => {
    GameStateManager._instance = null;
  });

  it("starts in the LOADING state with no previous state", () => {
    const gsm = new GameStateManager();
    expect(gsm.getCurrentState()).toBe(GameStates.LOADING);
    expect(gsm.getPreviousState()).toBeNull();
  });

  it("is a singleton — repeated construction returns the same instance", () => {
    const a = new GameStateManager();
    const b = new GameStateManager();
    expect(a).toBe(b);
  });

  it("getInstance() returns the same singleton as `new`", () => {
    const a = new GameStateManager();
    const b = GameStateManager.getInstance();
    expect(a).toBe(b);
  });

  it("getInstance() lazily constructs the instance", () => {
    const gsm = GameStateManager.getInstance();
    expect(gsm).toBeInstanceOf(GameStateManager);
  });

  it("setState() transitions to a valid state and records previous", () => {
    const gsm = new GameStateManager();
    gsm.setState(GameStates.MENU);
    expect(gsm.getCurrentState()).toBe(GameStates.MENU);
    expect(gsm.getPreviousState()).toBe(GameStates.LOADING);
  });

  it("setState() ignores unknown state values", () => {
    const gsm = new GameStateManager();
    gsm.setState("not-a-real-state");
    expect(gsm.getCurrentState()).toBe(GameStates.LOADING);
  });

  it("setState() is a no-op when already in that state", () => {
    const gsm = new GameStateManager();
    gsm.setState(GameStates.MENU);
    const exitCb = vi.fn();
    gsm.on("exit", GameStates.MENU, exitCb);
    gsm.setState(GameStates.MENU);
    expect(exitCb).not.toHaveBeenCalled();
    expect(gsm.getPreviousState()).toBe(GameStates.LOADING);
  });

  it("fires exit/enter/change callbacks on transition", () => {
    const gsm = new GameStateManager();
    const onExitLoading = vi.fn();
    const onEnterMenu = vi.fn();
    const onChangeMenu = vi.fn();
    gsm.on("exit", GameStates.LOADING, onExitLoading);
    gsm.on("enter", GameStates.MENU, onEnterMenu);
    gsm.on("change", GameStates.MENU, onChangeMenu);

    gsm.setState(GameStates.MENU);

    expect(onExitLoading).toHaveBeenCalledWith(GameStates.LOADING);
    expect(onEnterMenu).toHaveBeenCalledWith(GameStates.MENU);
    expect(onChangeMenu).toHaveBeenCalledWith(
      GameStates.MENU,
      GameStates.LOADING,
    );
  });

  it("swallows errors thrown inside state callbacks", () => {
    const gsm = new GameStateManager();
    gsm.on("enter", GameStates.MENU, () => {
      throw new Error("boom");
    });
    expect(() => gsm.setState(GameStates.MENU)).not.toThrow();
  });

  it("is(state) reports whether current state matches", () => {
    const gsm = new GameStateManager();
    expect(gsm.is(GameStates.LOADING)).toBe(true);
    expect(gsm.is(GameStates.MENU)).toBe(false);
  });

  it("isAnyOf(...states) reports whether current state is among given states", () => {
    const gsm = new GameStateManager();
    expect(gsm.isAnyOf(GameStates.MENU, GameStates.LOADING)).toBe(true);
    expect(gsm.isAnyOf(GameStates.MENU, GameStates.PLAYING)).toBe(false);
  });

  it("multiple callbacks for the same event/state all fire", () => {
    const gsm = new GameStateManager();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    gsm.on("enter", GameStates.MENU, cb1);
    gsm.on("enter", GameStates.MENU, cb2);
    gsm.setState(GameStates.MENU);
    expect(cb1).toHaveBeenCalledTimes(1);
    expect(cb2).toHaveBeenCalledTimes(1);
  });
});
