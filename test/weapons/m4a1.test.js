import { describe, it, expect, vi, beforeEach } from "vitest";
import * as THREE from "three";

vi.mock("../../src/utils/loadGLTF.js", () => ({ loadGLTF: vi.fn() }));

const { loadGLTF } = await import("../../src/utils/loadGLTF.js");
const { M4A1 } = await import("../../src/weapons/models/m4a1.js");

const materials = { metal: new THREE.MeshStandardMaterial() };

describe("M4A1 model loading", () => {
  beforeEach(() => {
    M4A1._template = null;
    M4A1._loading = null;
    loadGLTF.mockReset();
  });

  it("loads the GLB once and reuses it", async () => {
    const scene = new THREE.Group();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), materials.metal));
    loadGLTF.mockResolvedValue({ scene });

    await Promise.all([M4A1.preload(), M4A1.preload()]);
    expect(loadGLTF).toHaveBeenCalledTimes(1);
    expect(M4A1._template).toBe(scene);
  });

  it("builds from a scaled, offset clone of the template", async () => {
    const scene = new THREE.Group();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), materials.metal));
    loadGLTF.mockResolvedValue({ scene });
    await M4A1.preload();

    const weapon = new M4A1();
    const group = new THREE.Group();
    weapon.buildModel(group, materials);
    const model = group.children[0];
    expect(model).not.toBe(scene);
    expect(model.scale.x).toBe(weapon.render.modelScale);
    expect(model.position.toArray()).toEqual(weapon.render.modelOffset);
  });

  it("falls back to the placeholder mesh when the GLB fails to load", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    loadGLTF.mockRejectedValue(new Error("404"));
    await M4A1.preload();
    expect(warn).toHaveBeenCalled();

    const group = new THREE.Group();
    new M4A1().buildModel(group, materials);
    expect(group.children).toHaveLength(1);
    expect(group.children[0].geometry).toBeInstanceOf(THREE.BoxGeometry);
  });
});
