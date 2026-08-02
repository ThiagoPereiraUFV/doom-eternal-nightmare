import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as THREE from "three";
import { ExplosionSystem } from "../../src/systems/ExplosionSystem.js";

describe("ExplosionSystem", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("spawnExplosion() adds particle meshes and a flash light to the scene", () => {
    const scene = new THREE.Scene();
    const es = new ExplosionSystem(scene);
    es.spawnExplosion(2, 3);
    expect(es._explosionParticles.length).toBe(20);
    // 20 particles + 1 point light
    expect(scene.children.length).toBe(21);
  });

  it("removes the flash light after 200ms", () => {
    const scene = new THREE.Scene();
    const es = new ExplosionSystem(scene);
    es.spawnExplosion(0, 0);
    const before = scene.children.length;
    vi.advanceTimersByTime(200);
    expect(scene.children.length).toBe(before - 1);
  });

  it("update() fades particle opacity and removes them once their lifetime ends", () => {
    const scene = new THREE.Scene();
    const es = new ExplosionSystem(scene);
    es.spawnExplosion(0, 0);
    for (let i = 0; i < 30; i++) {
      es.update(0.05);
    }
    expect(es._explosionParticles.length).toBe(0);
  });

  it("update() on an empty system is a no-op", () => {
    const scene = new THREE.Scene();
    const es = new ExplosionSystem(scene);
    expect(() => es.update(0.016)).not.toThrow();
  });
});
