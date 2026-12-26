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

  it("spawnExplosion() adds particle meshes and lights the flash", () => {
    const scene = new THREE.Scene();
    const es = new ExplosionSystem(scene);
    es.spawnExplosion(2, 3);
    expect(es._explosionParticles.length).toBe(20);
    // 20 particles + 1 point light
    expect(scene.children.length).toBe(21);
    expect(es._flash.intensity).toBeGreaterThan(0);
    expect(es._flash.position.x).toBe(2);
  });

  it("switches the flash off after 200ms without changing the light count", () => {
    const scene = new THREE.Scene();
    const es = new ExplosionSystem(scene);
    es.spawnExplosion(0, 0);
    vi.advanceTimersByTime(150);
    es.spawnExplosion(1, 1);
    vi.advanceTimersByTime(150);
    expect(es._flash.intensity).toBeGreaterThan(0);
    vi.advanceTimersByTime(50);
    expect(es._flash.intensity).toBe(0);
    expect(scene.children).toContain(es._flash);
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
