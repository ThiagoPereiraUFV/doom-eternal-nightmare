import { describe, it, expect, vi, beforeEach } from "vitest";
import * as THREE from "three";

vi.mock("../../../src/utils/loadGLTF.js", () => ({ loadGLTF: vi.fn() }));

const { loadGLTF } = await import("../../../src/utils/loadGLTF.js");
const { M1Abrams } = await import("../../../src/vehicles/models/m1_abrams.js");
const { TankCannon } = await import("../../../src/vehicles/TankCannon.js");
const { GameConfig } = await import("../../../src/config/GameConfig.js");

// Model-space triangle centroids, one per region of the split.
const REGIONS = {
  hull: [0, -0.1, 0],
  turret: [0, 0.08, -0.1],
  gun: [0, 0.03, 0.3],
  rearDeck: [0, 0.02, -0.3], // under the sloped cut behind the turret
  behindTurret: [0, 0.1, -0.4], // past the turret's rear limit
};

/**
 * A scene shaped like the build output: positions stored at 2x with a 0.5
 * node scale (what quantization does), so the split must use the node
 * transform to classify in model space.
 */
function fakeGltf() {
  const positions = [];
  const indices = [];
  for (const [x, y, z] of Object.values(REGIONS)) {
    const base = positions.length / 3;
    const d = 0.001;
    positions.push(x * 2, y * 2, z * 2);
    positions.push((x + d) * 2, y * 2, z * 2);
    positions.push(x * 2, y * 2, (z + d) * 2);
    // Nudge the first two vertices so the centroid sits on the target point.
    positions[base * 3] -= (d / 3) * 2;
    positions[base * 3 + 2] -= (d / 3) * 2;
    indices.push(base, base + 1, base + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  const material = new THREE.MeshStandardMaterial({ metalness: 1 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(0.5);
  const scene = new THREE.Group();
  scene.add(mesh);
  return { scene, material };
}

describe("M1Abrams", () => {
  beforeEach(() => {
    M1Abrams._template = null;
    M1Abrams._loading = null;
    loadGLTF.mockReset();
  });

  it("is a drivable vehicle armed with a tank cannon and two hatch seats", () => {
    const tank = new M1Abrams(5, 6, 0.5);
    expect(tank.name).toBe("M1 ABRAMS");
    expect([tank.x, tank.y, tank.angle]).toEqual([5, 6, 0.5]);
    expect(tank.weapon).toBeInstanceOf(TankCannon);
    expect(tank.seats).toHaveLength(2);
    expect(tank.weapon.shotOriginHeight).toBeCloseTo(tank.muzzleHeight);
  });

  it("caps gun elevation so the barrel tip stays under the ceiling", () => {
    const tank = new M1Abrams(0, 0);
    expect(tank.maxGunElevation).toBeLessThan(0.349); // below the real +20°
    // 2.43-unit barrel from the trunnion, tip radius ~0.06
    const tipTop =
      tank.muzzleHeight + 2.433 * Math.sin(tank.maxGunElevation) + 0.06;
    expect(tipTop).toBeLessThan(GameConfig.MAP.CEILING_HEIGHT);
    expect(tank.minGunElevation).toBeCloseTo(-0.1745);
  });

  it("splits the mesh into hull, turret and gun in model space", async () => {
    const { scene, material } = fakeGltf();
    loadGLTF.mockResolvedValue({ scene });
    await M1Abrams.preload();

    const t = M1Abrams._template;
    expect(t.hull.index.count).toBe(9); // hull, rear deck, behind turret
    expect(t.turret.index.count).toBe(3);
    expect(t.gun.index.count).toBe(3);
    expect(t.material).toBe(material);
    expect(material.metalness).toBeLessThan(1); // black without an env map
  });

  it("loads the GLB only once", async () => {
    loadGLTF.mockResolvedValue(fakeGltf());
    await Promise.all([M1Abrams.preload(), M1Abrams.preload()]);
    expect(loadGLTF).toHaveBeenCalledTimes(1);
  });

  it("builds hull, traversing turret and elevating gun from the template", async () => {
    loadGLTF.mockResolvedValue(fakeGltf());
    await M1Abrams.preload();

    const tank = new M1Abrams(0, 0);
    const root = new THREE.Group();
    tank.buildModel(root);
    expect(tank.turretPivot).toBeInstanceOf(THREE.Group);
    expect(tank.turretPivot.children).toContain(tank.gunPivot);

    // Pivots only rotate parts; the gun's vertices stay where the model put
    // them when both rotations are zero.
    root.updateMatrixWorld(true);
    const gunMesh = tank.gunPivot.children[0];
    // Parts share one vertex buffer; the gun's vertices come via its index.
    const firstGunVertex = gunMesh.geometry.index.array[0];
    const vertex = new THREE.Vector3()
      .fromBufferAttribute(gunMesh.geometry.attributes.position, firstGunVertex)
      .applyMatrix4(gunMesh.matrixWorld);
    const model = root.children[0];
    const expected = new THREE.Vector3(
      (REGIONS.gun[0] - 0.001 / 3) * 2,
      REGIONS.gun[1] * 2,
      (REGIONS.gun[2] - 0.001 / 3) * 2,
    )
      .multiplyScalar(0.5)
      .applyMatrix4(model.matrixWorld);
    expect(vertex.distanceTo(expected)).toBeLessThan(1e-6);
  });

  it("falls back to a box model when the GLB can't load", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    loadGLTF.mockRejectedValue(new Error("offline"));
    await M1Abrams.preload();
    expect(warn).toHaveBeenCalled();

    const tank = new M1Abrams(0, 0);
    const root = new THREE.Group();
    tank.buildModel(root);
    expect(root.children.length).toBeGreaterThan(0);
    expect(tank.turretPivot).toBeTruthy();
    expect(tank.gunPivot).toBeTruthy();
  });
});
