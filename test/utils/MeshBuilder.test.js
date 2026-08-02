import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { MeshBuilder, MeshBuilderMixin } from "../../src/utils/MeshBuilder.js";

function makeMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xffffff });
}

describe("MeshBuilder", () => {
  it("box() adds a positioned/rotated box mesh to the group", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    const mesh = b.box(1, 2, 3, makeMaterial(), 1, 2, 3, 0.1, 0.2, 0.3);
    expect(group.children).toContain(mesh);
    expect(mesh.geometry).toBeInstanceOf(THREE.BoxGeometry);
    expect(mesh.position.x).toBe(1);
    expect(mesh.rotation.x).toBeCloseTo(0.1);
  });

  it("sphere() adds a sphere mesh", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    const mesh = b.sphere(0.5, makeMaterial(), 0, 1, 0);
    expect(mesh.geometry).toBeInstanceOf(THREE.SphereGeometry);
  });

  it("cone() adds a cone mesh", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    const mesh = b.cone(0.2, 0.5, makeMaterial(), 0, 0, 0);
    expect(mesh.geometry).toBeInstanceOf(THREE.ConeGeometry);
  });

  it("cyl() adds a cylinder mesh with rotation applied", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    const mesh = b.cyl(0.1, 0.1, 0.5, makeMaterial(), 0, 0, 0, Math.PI / 2);
    expect(mesh.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    expect(mesh.rotation.x).toBeCloseTo(Math.PI / 2);
  });

  it("torus() adds a torus mesh", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    const mesh = b.torus(0.3, 0.05, makeMaterial(), 0, 0, 0);
    expect(mesh.geometry).toBeInstanceOf(THREE.TorusGeometry);
  });

  it("ring() adds a ring mesh", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    const mesh = b.ring(0.3, 0.1, makeMaterial(), 0, 0, 0);
    expect(mesh.geometry).toBeInstanceOf(THREE.RingGeometry);
  });

  it("addBox/addCyl/addTorus/addRing aliases delegate to their base methods", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    expect(
      b.addBox(0.1, 0.1, 0.1, makeMaterial(), 0, 0, 0).geometry,
    ).toBeInstanceOf(THREE.BoxGeometry);
    expect(
      b.addCyl(0.1, 0.1, 0.1, makeMaterial(), 0, 0, 0).geometry,
    ).toBeInstanceOf(THREE.CylinderGeometry);
    expect(
      b.addTorus(0.1, 0.02, makeMaterial(), 0, 0, 0).geometry,
    ).toBeInstanceOf(THREE.TorusGeometry);
    expect(
      b.addRing(0.2, 0.1, makeMaterial(), 0, 0, 0).geometry,
    ).toBeInstanceOf(THREE.RingGeometry);
  });

  it("addTube() builds an outer cylinder, inner cylinder, and two end caps", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    b.addTube(0.1, 0.08, 0.5, makeMaterial(), 0, 0, 0);
    // outer cyl + inner cyl + 2 rings = 4 children
    expect(group.children.length).toBe(4);
  });

  it("defaults to an empty material palette when constructed without one", () => {
    const group = new THREE.Group();
    const b = new MeshBuilder(group);
    expect(b.mat).toEqual({});
  });

  describe("spawnMesh / removeMesh (via MeshBuilderMixin subclass)", () => {
    class Widget extends MeshBuilderMixin(class {}) {
      createMesh(group, mat) {
        this.g = group;
        this.box(0.1, 0.1, 0.1, mat.body, 0, 0, 0);
      }
    }

    it("spawnMesh() builds a sub-group and adds it to the parent group", () => {
      const parent = new THREE.Group();
      const widget = new Widget();
      widget.spawnMesh(parent, { body: makeMaterial() });
      expect(widget.mesh).toBeInstanceOf(THREE.Group);
      expect(parent.children).toContain(widget.mesh);
      expect(widget.mesh.children.length).toBe(1);
    });

    it("removeMesh() detaches the mesh and clears the reference", () => {
      const parent = new THREE.Group();
      const widget = new Widget();
      widget.spawnMesh(parent, { body: makeMaterial() });
      const meshRef = widget.mesh;
      widget.removeMesh(parent);
      expect(parent.children).not.toContain(meshRef);
      expect(widget.mesh).toBeNull();
    });

    it("removeMesh() is a no-op when there is no mesh", () => {
      const parent = new THREE.Group();
      const widget = new Widget();
      expect(() => widget.removeMesh(parent)).not.toThrow();
    });
  });
});
