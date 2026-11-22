import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { Vehicle } from "../../src/vehicles/Vehicle.js";

function openMap(size = 30) {
  const map = [];
  for (let y = 0; y < size; y++) {
    map[y] = [];
    for (let x = 0; x < size; x++) {
      map[y][x] =
        x === 0 || y === 0 || x === size - 1 || y === size - 1 ? 1 : 0;
    }
  }
  return map;
}

const STATS = {
  length: 4,
  width: 2,
  maxSpeed: 4,
  maxReverseSpeed: 2,
  acceleration: 2,
  drag: 4,
  turnRate: 1,
  turretOffset: 0.5,
  seats: [{ forward: 1, left: 0.5, elevation: 0.7 }],
  minGunElevation: -0.2,
  maxGunElevation: 0.3,
  muzzleHeight: 1,
};

class TestVehicle extends Vehicle {
  constructor(x = 15, y = 15, angle = 0, stats = STATS) {
    super("TEST", x, y, angle, stats);
  }
  buildModel(group) {
    this.turretPivot = new THREE.Group();
    this.gunPivot = new THREE.Group();
    this.turretPivot.add(this.gunPivot);
    group.add(this.turretPivot);
  }
}

class BareVehicle extends Vehicle {
  constructor() {
    super("BARE", 5, 5, 0, {
      length: 2,
      width: 1,
      maxSpeed: 1,
      maxReverseSpeed: 1,
      acceleration: 1,
      drag: 1,
      turnRate: 1,
    });
  }
}

describe("Vehicle", () => {
  it("is abstract", () => {
    expect(() => new Vehicle("X", 0, 0, 0, STATS)).toThrow(/abstract/);
  });

  it("requires subclasses to build their model", () => {
    expect(() => new BareVehicle().buildModel(new THREE.Group())).toThrow(
      /buildModel/,
    );
  });

  it("defaults optional turret, seat and gun stats", () => {
    const v = new BareVehicle();
    expect(v.turretOffset).toBe(0);
    expect(v.seats).toEqual([]);
    expect(v.minGunElevation).toBe(0);
    expect(v.maxGunElevation).toBe(0);
    expect(v.muzzleHeight).toBe(0);
  });

  it("turret starts aligned with the hull", () => {
    const v = new TestVehicle(15, 15, 1.2);
    expect(v.turretAngle).toBe(1.2);
  });

  describe("drive()", () => {
    it("accelerates with throttle and moves along the heading", () => {
      const v = new TestVehicle();
      v.drive(1, 0, 0.5, openMap());
      expect(v.speed).toBeCloseTo(1);
      expect(v.x).toBeCloseTo(15.5);
      expect(v.y).toBeCloseTo(15);
    });

    it("caps forward and reverse speed", () => {
      const v = new TestVehicle();
      const map = openMap();
      for (let i = 0; i < 20; i++) {
        v.drive(1, 0, 0.1, map);
        v.x = 15; // stay clear of walls while saturating speed
      }
      expect(v.speed).toBe(4);
      for (let i = 0; i < 60; i++) {
        v.drive(-1, 0, 0.1, map);
        v.x = 15;
      }
      expect(v.speed).toBe(-2);
    });

    it("coasts to a stop under drag without overshooting", () => {
      const v = new TestVehicle();
      v.speed = 1;
      v.drive(0, 0, 0.1, openMap());
      expect(v.speed).toBeCloseTo(0.6);
      v.drive(0, 0, 1, openMap());
      expect(v.speed).toBe(0);
    });

    it("pivots in place when steering at standstill", () => {
      const v = new TestVehicle();
      v.drive(0, 1, 0.5, openMap());
      expect(v.angle).toBeCloseTo(0.5);
      expect(v.x).toBe(15);
    });

    it("stops dead instead of driving into a wall", () => {
      const v = new TestVehicle(26.5, 15, 0); // nose 0.5 short of the wall
      v.speed = 4;
      v.drive(1, 0, 0.5, openMap());
      expect(v.x).toBe(26.5);
      expect(v.speed).toBe(0);
    });

    it("refuses a rotation that would swing the hull into a wall", () => {
      const v = new TestVehicle(15, 2.1, 0); // side 0.1 from the top wall
      v.drive(0, 1, 1, openMap());
      expect(v.angle).toBe(0);
    });
  });

  describe("fitsAt()", () => {
    it("is true in open space and false overlapping a wall", () => {
      const v = new TestVehicle();
      const map = openMap();
      expect(v.fitsAt(15, 15, 0, map)).toBe(true);
      expect(v.fitsAt(2, 15, 0, map)).toBe(false);
      expect(v.fitsAt(15, 15, Math.PI / 2, map)).toBe(true);
    });
  });

  describe("hull geometry", () => {
    it("measures distance from a point to the hull outline", () => {
      const v = new TestVehicle();
      expect(v.distanceToHull(15, 15)).toBe(0);
      expect(v.distanceToHull(18, 15)).toBeCloseTo(1);
      expect(v.distanceToHull(15, 17)).toBeCloseTo(1);
    });

    it("respects the heading when measuring", () => {
      const v = new TestVehicle(15, 15, Math.PI / 2); // long axis along y
      expect(v.distanceToHull(15, 17.5)).toBeCloseTo(0.5);
      expect(v.distanceToHull(16.5, 15)).toBeCloseTo(0.5);
    });

    it("pushes overlapping circles out along the shallowest axis", () => {
      const v = new TestVehicle();
      const side = v.pushOutVector(15, 15.9, 0.3); // near the +y side
      expect(side.x).toBeCloseTo(0);
      expect(side.y).toBeCloseTo(0.4);
      const front = v.pushOutVector(16.9, 15, 0.3); // near the nose
      expect(front.x).toBeCloseTo(0.4);
      expect(front.y).toBeCloseTo(0);
      expect(v.pushOutVector(20, 20, 0.3)).toBeNull();
    });

    it("pushes a point exactly at the centre out somewhere", () => {
      const v = new TestVehicle();
      const push = v.pushOutVector(15, 15, 0.3);
      expect(Math.hypot(push.x, push.y)).toBeGreaterThan(0);
    });

    it("offers dismount points on all four sides, clear of the hull", () => {
      const v = new TestVehicle();
      const points = v.exitPoints(0.5);
      expect(points).toHaveLength(4);
      for (const p of points) {
        expect(v.distanceToHull(p.x, p.y)).toBeCloseTo(0.5);
      }
    });
  });

  describe("seats", () => {
    it("places a seat relative to the turret pivot", () => {
      const v = new TestVehicle();
      // pivot at x 15.5; seat 1 forward and 0.5 to the left (-y at angle 0)
      const seat = v.seatPosition(0);
      expect(seat.x).toBeCloseTo(16.5);
      expect(seat.y).toBeCloseTo(14.5);
      expect(seat.elevation).toBe(0.7);
    });

    it("seats follow turret traverse", () => {
      const v = new TestVehicle();
      v.turretAngle = Math.PI / 2;
      const seat = v.seatPosition(0);
      expect(seat.x).toBeCloseTo(16); // 15.5 pivot + 0.5 left (+x when facing +y)
      expect(seat.y).toBeCloseTo(16);
    });
  });

  describe("aimGunAt()", () => {
    it("elevates toward a point and clamps to the mount limits", () => {
      const v = new TestVehicle();
      v.aimGunAt(20, 15, 1); // level with the muzzle
      expect(v.gunElevation).toBeCloseTo(0);
      v.aimGunAt(20, 15, 0); // 1 down over 5: atan(0.2), inside the limit
      expect(v.gunElevation).toBeCloseTo(-Math.atan(0.2));
      v.aimGunAt(16, 15, 10);
      expect(v.gunElevation).toBe(0.3);
      v.aimGunAt(16, 15, -10);
      expect(v.gunElevation).toBe(-0.2);
    });
  });

  describe("mesh", () => {
    it("spawns a mesh and syncs hull, turret and gun each frame", () => {
      const v = new TestVehicle(10, 12, 0.4);
      const group = new THREE.Group();
      v.spawnMesh(group);
      expect(group.children).toContain(v.mesh);

      v.turretAngle = 1;
      v.gunElevation = 0.2;
      v.updateMesh();
      expect(v.mesh.position.x).toBe(10);
      expect(v.mesh.position.z).toBe(12);
      expect(v.mesh.rotation.y).toBeCloseTo(Math.PI / 2 - 0.4);
      expect(v.turretPivot.rotation.y).toBeCloseTo(-0.6);
      expect(v.gunPivot.rotation.x).toBeCloseTo(-0.2);
    });

    it("updateMesh is a no-op before the mesh exists", () => {
      expect(() => new TestVehicle().updateMesh()).not.toThrow();
    });

    it("works without turret or gun pivots", () => {
      const v = new TestVehicle();
      v.buildModel = () => {};
      v.spawnMesh(new THREE.Group());
      v.turretPivot = null;
      expect(() => v.updateMesh()).not.toThrow();
    });
  });
});
