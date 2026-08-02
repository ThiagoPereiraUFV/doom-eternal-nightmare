import { describe, it, expect, vi, afterEach } from "vitest";
import * as THREE from "three";
import { BloodSystem } from "../../src/systems/BloodSystem.js";

describe("BloodSystem", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("adds a blood pool group to the scene on construction", () => {
    const scene = new THREE.Scene();
    new BloodSystem(scene);
    expect(scene.children.length).toBe(1);
  });

  it("spawnBlood() adds particle meshes and a pool to the scene", () => {
    const scene = new THREE.Scene();
    const bs = new BloodSystem(scene);
    const before = scene.children.length;
    bs.spawnBlood(1, 1, 1);
    expect(scene.children.length).toBeGreaterThan(before);
    expect(bs._bloodParticles.length).toBeGreaterThan(0);
  });

  it("spawnBlood() with high intensity also adds wall splatter", () => {
    const scene = new THREE.Scene();
    const bs = new BloodSystem(scene);
    bs.spawnBlood(1, 1, 2);
    expect(bs._bloodPoolGroup.children.length).toBeGreaterThan(1);
  });

  it("update() applies gravity and eventually sticks particles to the floor", () => {
    const scene = new THREE.Scene();
    const bs = new BloodSystem(scene);
    vi.spyOn(Math, "random").mockReturnValue(0); // deterministic spawn
    bs.spawnBlood(0, 0, 1);
    for (let i = 0; i < 200; i++) {
      bs.update(0.1);
    }
    expect(bs._bloodParticles.every((p) => p.stuck)).toBe(true);
  });

  it("update() grows stuck pool meshes toward maxScale then stops growing", () => {
    const scene = new THREE.Scene();
    const bs = new BloodSystem(scene);
    vi.spyOn(Math, "random").mockReturnValue(0);
    bs.spawnBlood(0, 0, 1);
    for (let i = 0; i < 60; i++) {
      bs.update(0.1);
    }
    const stuckParticle = bs._bloodParticles[0];
    expect(stuckParticle.mesh.userData.growPool).toBe(false);
  });

  it("update() removes particles once their post-stick lifetime expires", () => {
    const scene = new THREE.Scene();
    const bs = new BloodSystem(scene);
    vi.spyOn(Math, "random").mockReturnValue(0.99); // maximize maxLife predictably-ish
    bs.spawnBlood(0, 0, 1);
    for (let i = 0; i < 5000; i++) {
      bs.update(0.1);
    }
    expect(bs._bloodParticles.length).toBe(0);
  });

  it("caps particle count at 200, removing the oldest excess", () => {
    const scene = new THREE.Scene();
    const bs = new BloodSystem(scene);
    for (let i = 0; i < 30; i++) {
      bs.spawnBlood(0, 0, 1); // each spawn adds up to ~14 particles
    }
    bs.update(0);
    expect(bs._bloodParticles.length).toBeLessThanOrEqual(200);
  });

  it("update() grows blood pool decals toward their target scale over time", () => {
    const scene = new THREE.Scene();
    const bs = new BloodSystem(scene);
    bs.spawnBlood(0, 0, 1);
    const pool = bs._bloodPoolGroup.children[0];
    const targetScale = pool.userData.targetScale;
    for (let i = 0; i < 20; i++) {
      bs.update(0.1);
    }
    expect(pool.scale.x).toBeGreaterThan(0.1);
    expect(pool.scale.x).toBeLessThanOrEqual(targetScale);
  });
});
