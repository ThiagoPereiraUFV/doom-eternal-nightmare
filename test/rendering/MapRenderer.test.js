import { describe, it, expect, vi, afterEach } from "vitest";
import * as THREE from "three";
import { MapRenderer } from "../../src/rendering/MapRenderer.js";
import { GameConfig } from "../../src/config/GameConfig.js";

function bigMap(size = 10) {
  const map = [];
  for (let y = 0; y < size; y++) {
    map[y] = [];
    for (let x = 0; x < size; x++) {
      if (x === 0 || y === 0 || x === size - 1 || y === size - 1) {
        map[y][x] = 1; // concrete border
      } else {
        map[y][x] = ((x + y) % 4) + 1; // cycles through wall types 1-4
      }
    }
  }
  return map;
}

describe("MapRenderer", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("adds a map group to the scene and builds wall/floor/ceiling materials", () => {
    const scene = new THREE.Scene();
    const mr = new MapRenderer(scene);
    expect(scene.children).toContain(mr._mapGroup);
    expect(mr._wallMats.concrete).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(mr._wallMats.brick).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(mr._wallMats.metal).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(mr._wallMats.stone).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(mr._floorMat).toBeInstanceOf(THREE.MeshLambertMaterial);
    // The first MapRenderer generates the wall textures, which is slow on CI.
  }, 30_000);

  it("build() populates the map group with floor, ceiling, and instanced walls", () => {
    const scene = new THREE.Scene();
    const mr = new MapRenderer(scene);
    mr.build(bigMap());
    // floor + ceiling + up to 4 instanced-mesh buckets
    expect(mr._mapGroup.children.length).toBeGreaterThanOrEqual(3);
  });

  it("build() is safe to call repeatedly (clears previous geometry/lights)", () => {
    const scene = new THREE.Scene();
    const mr = new MapRenderer(scene);
    mr.build(bigMap());
    const firstChildCount = mr._mapGroup.children.length;
    mr.build(bigMap());
    expect(mr._mapGroup.children.length).toBe(firstChildCount);
  });

  it("spawns torch lights on some wall tiles and updateLights() flickers them", () => {
    const scene = new THREE.Scene();
    const mr = new MapRenderer(scene);
    vi.spyOn(Math, "random").mockReturnValue(0); // always below the 0.03 torch threshold
    mr.build(bigMap());
    expect(mr._wallLights.length).toBeGreaterThan(0);
    expect(() => mr.updateLights(1.5)).not.toThrow();
    const light = mr._wallLights[0];
    expect(light.light.intensity).not.toBe(light.base);
  });

  it("lights only the torches nearest the viewer", () => {
    const mr = new MapRenderer(new THREE.Scene());
    mr.build(bigMap(60));
    const { position } = mr._wallLights[3].light;
    mr.updateLights(0, position.x, position.z);
    const lit = mr._wallLights.filter(({ light }) => light.visible);
    expect(lit.length).toBe(5);
    expect(mr._wallLights[3].light.visible).toBe(true);
    expect(mr._wallLights[3].light.intensity).toBeGreaterThan(0);
  });

  it("puts torches on 3% of wall tiles", () => {
    const mr = new MapRenderer(new THREE.Scene());
    mr.build(bigMap()); // 10x10, every tile a wall
    expect(mr._wallLights.length).toBe(3);
  });

  it("caps torches at MAX_TORCH_LIGHTS on large maps", () => {
    const mr = new MapRenderer(new THREE.Scene());
    mr.build(bigMap(60)); // 3600 walls would be 108 torches uncapped
    expect(mr._wallLights.length).toBe(GameConfig.MAP.MAX_TORCH_LIGHTS);
  });

  it("places torches on distinct wall tiles", () => {
    const mr = new MapRenderer(new THREE.Scene());
    mr.build(bigMap(60));
    const spots = mr._wallLights.map(
      ({ light }) => `${light.position.x},${light.position.z}`,
    );
    expect(new Set(spots).size).toBe(spots.length);
  });

  it("spawns no torches when 3% of the walls rounds to zero", () => {
    const mr = new MapRenderer(new THREE.Scene());
    mr.build(bigMap(3)); // 9 walls -> 0.27 torches
    expect(mr._wallLights.length).toBe(0);
  });

  it("falls back to the concrete bucket for an unrecognized wall type code", () => {
    const scene = new THREE.Scene();
    const mr = new MapRenderer(scene);
    const map = [
      [1, 1, 1],
      [1, 99, 1], // out-of-range type code
      [1, 1, 1],
    ];
    expect(() => mr.build(map)).not.toThrow();
  });
});
