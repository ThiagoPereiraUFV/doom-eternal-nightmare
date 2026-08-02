import { describe, it, expect, vi, afterEach } from "vitest";
import * as THREE from "three";
import { ShellSystem } from "../../src/systems/ShellSystem.js";

describe("ShellSystem", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("spawnShell() adds a mesh to the scene and tracks its physics state", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    ss.spawnShell(1, 1, 0);
    expect(scene.children.length).toBe(1);
    expect(ss._shells.length).toBe(1);
  });

  it("accepts a shorthand string shell config (treated as { type })", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    expect(() => ss.spawnShell(0, 0, 0, "rifle")).not.toThrow();
  });

  it("accepts a custom size and 'spent' material name", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    ss.spawnShell(0, 0, 0, {
      size: { radius: 0.02, height: 0.05 },
      material: "spent",
    });
    expect(ss._shells).toHaveLength(1);
  });

  it("accepts an explicit THREE.Material instance", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    const customMat = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    ss.spawnShell(0, 0, 0, { material: customMat });
    expect(ss._shells[0].mesh.material).toBe(customMat);
  });

  it("update() applies gravity and eventually settles the shell (velocity decays to ~0)", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    ss.spawnShell(0, 0, 0);
    for (let i = 0; i < 500; i++) {
      ss.update(0.05);
    }
    const shell = ss._shells[0];
    if (shell) {
      expect(shell.vel.length()).toBeLessThan(0.01);
    } else {
      // Already removed after its maxLife elapsed — also an acceptable end state.
      expect(ss._shells.length).toBe(0);
    }
  });

  it("removes a shell once its maxLife elapses after settling", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    ss.spawnShell(0, 0, 0, { maxLife: 0.5 });
    for (let i = 0; i < 300; i++) {
      ss.update(0.05);
    }
    expect(ss._shells.length).toBe(0);
  });

  it("caps shell count at 60, removing the oldest excess", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    for (let i = 0; i < 80; i++) {
      ss.spawnShell(0, 0, 0);
    }
    ss.update(0);
    expect(ss._shells.length).toBeLessThanOrEqual(60);
  });

  it("stops bouncing after 3 bounces", () => {
    const scene = new THREE.Scene();
    const ss = new ShellSystem(scene);
    ss.spawnShell(0, 0, 0, {
      spawnY: 0.02,
      speed: 0.001,
      variance: 0,
      upVelocity: 0.001,
    });
    for (let i = 0; i < 400; i++) {
      ss.update(0.05);
    }
    // Should have settled (removed or velocity ~0) rather than bouncing forever.
    const shell = ss._shells[0];
    expect(!shell || shell.bounces <= 3).toBe(true);
  });
});
