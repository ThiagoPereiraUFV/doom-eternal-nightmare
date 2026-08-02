import { describe, it, expect, vi, afterEach } from "vitest";
import * as THREE from "three";
import { DeathAnimationSystem } from "../../src/systems/DeathAnimationSystem.js";

describe("DeathAnimationSystem", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("start() re-parents the mesh into the scene and tracks it", () => {
    const scene = new THREE.Scene();
    const das = new DeathAnimationSystem(scene);
    const mesh = new THREE.Group();
    mesh.position.y = 1;
    das.start(mesh);
    expect(scene.children).toContain(mesh);
    expect(das._dyingEnemies).toHaveLength(1);
  });

  it("start() is a no-op for a null/undefined mesh", () => {
    const scene = new THREE.Scene();
    const das = new DeathAnimationSystem(scene);
    expect(() => das.start(null)).not.toThrow();
    expect(das._dyingEnemies).toHaveLength(0);
  });

  it("update() eases the mesh down and rotates it, removing it once complete", () => {
    const scene = new THREE.Scene();
    const das = new DeathAnimationSystem(scene);
    const mesh = new THREE.Group();
    mesh.position.y = 1;
    vi.spyOn(performance, "now").mockReturnValue(0);
    das.start(mesh);

    das.update(0.6); // halfway through the 1.2s animation
    expect(mesh.position.y).toBeLessThan(1);
    expect(mesh.position.y).toBeGreaterThan(1 - 0.55);

    das.update(1.3); // past the animation duration
    expect(das._dyingEnemies).toHaveLength(0);
    expect(scene.children).not.toContain(mesh);
  });

  it("clear() immediately cancels all in-progress animations", () => {
    const scene = new THREE.Scene();
    const das = new DeathAnimationSystem(scene);
    const mesh1 = new THREE.Group();
    const mesh2 = new THREE.Group();
    das.start(mesh1);
    das.start(mesh2);
    das.clear();
    expect(das._dyingEnemies).toHaveLength(0);
    expect(scene.children).not.toContain(mesh1);
    expect(scene.children).not.toContain(mesh2);
  });

  it("rotates around whichever axis was randomly chosen", () => {
    const scene = new THREE.Scene();
    const das = new DeathAnimationSystem(scene);
    vi.spyOn(Math, "random").mockReturnValue(0.9); // rotDir=-1, rotAxis='z'
    const mesh = new THREE.Group();
    das.start(mesh);
    das.update(das._dyingEnemies[0].startTime + 0.6);
    expect(mesh.rotation.z).not.toBe(0);
  });
});
