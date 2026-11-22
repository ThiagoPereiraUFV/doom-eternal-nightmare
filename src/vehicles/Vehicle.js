/**
 * Base Vehicle Class
 * A drivable entity with an oriented rectangular hull. Concrete vehicles
 * (src/vehicles/models/) supply stats, a mounted weapon and the 3D model.
 *
 * World convention matches the rest of the game: angle 0 faces +X, the map's
 * y axis is Three.js z. `angle` is the hull heading, `turretAngle` the
 * world-space aim of the mounted weapon.
 */

import * as THREE from "three";
import { Entity } from "../entities/Entity.js";
import { isWalkable, clamp } from "../utils/MathUtils.js";

// Hull collision is checked on a grid of sample points; 0.5 is half a tile,
// fine enough that no wall tile can slip between two samples.
const HULL_SAMPLE_STEP = 0.5;

export class Vehicle extends Entity {
  /**
   * @param {string} name
   * @param {number} x
   * @param {number} y
   * @param {number} angle
   * @param {object} stats
   */
  constructor(name, x, y, angle, stats) {
    super(x, y);
    if (new.target === Vehicle) {
      throw new Error("Vehicle is abstract and cannot be instantiated");
    }

    this.name = name;
    this.angle = angle;
    this.turretAngle = angle;
    this.speed = 0;

    this.length = stats.length;
    this.width = stats.width;
    this.maxSpeed = stats.maxSpeed;
    this.maxReverseSpeed = stats.maxReverseSpeed;
    this.acceleration = stats.acceleration;
    this.drag = stats.drag;
    this.turnRate = stats.turnRate;

    // Turret pivot, forward of the hull centre along the heading.
    this.turretOffset = stats.turretOffset ?? 0;
    // Crew positions that turn with the turret: { forward, left } from the
    // pivot in the turret's frame, and the rider's feet height.
    this.seats = stats.seats ?? [];

    // Main gun elevation (radians, + is up) within the mount's limits.
    this.gunElevation = 0;
    this.minGunElevation = stats.minGunElevation ?? 0;
    this.maxGunElevation = stats.maxGunElevation ?? 0;
    this.muzzleHeight = stats.muzzleHeight ?? 0;

    this.weapon = null;
    this.occupant = null;
    this.mesh = null;
  }

  /**
   * Build the vehicle's 3D model into `group`. Must set `this.turretPivot`
   * if the vehicle has a rotating turret, and `this.gunPivot` (a child of it)
   * if the gun elevates.
   * @abstract
   */
  buildModel(_group) {
    throw new Error("buildModel() must be implemented by subclass");
  }

  /**
   * Advance hull physics one step.
   * @param {number} throttle - -1 (reverse) .. 1 (forward)
   * @param {number} steer    - -1 (left) .. 1 (right)
   * @param {number} dt       - seconds
   * @param {number[][]} map
   */
  drive(throttle, steer, dt, map) {
    if (throttle !== 0) {
      this.speed += throttle * this.acceleration * dt;
    } else {
      const decel = Math.min(Math.abs(this.speed), this.drag * dt);
      this.speed -= Math.sign(this.speed) * decel;
    }
    this.speed = clamp(this.speed, -this.maxReverseSpeed, this.maxSpeed);

    // Tracked vehicles pivot in place, so steering doesn't depend on speed.
    const nextAngle = this.angle + steer * this.turnRate * dt;
    if (this.fitsAt(this.x, this.y, nextAngle, map)) {
      this.angle = nextAngle;
    }

    const nx = this.x + Math.cos(this.angle) * this.speed * dt;
    const ny = this.y + Math.sin(this.angle) * this.speed * dt;
    if (this.fitsAt(nx, ny, this.angle, map)) {
      this.x = nx;
      this.y = ny;
    } else {
      this.speed = 0;
    }
  }

  /**
   * Whether the hull fits entirely on walkable tiles at the given pose.
   */
  fitsAt(x, y, angle, map) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const halfL = this.length / 2;
    const halfW = this.width / 2;
    const stepsL = Math.ceil(this.length / HULL_SAMPLE_STEP);
    const stepsW = Math.ceil(this.width / HULL_SAMPLE_STEP);

    for (let i = 0; i <= stepsL; i++) {
      const lx = -halfL + (this.length * i) / stepsL;
      for (let j = 0; j <= stepsW; j++) {
        const ly = -halfW + (this.width * j) / stepsW;
        const wx = x + lx * cos - ly * sin;
        const wy = y + lx * sin + ly * cos;
        if (!isWalkable(map, Math.floor(wx), Math.floor(wy))) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Convert a world point into hull-local coordinates (x along heading).
   */
  _toLocal(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    return { lx: dx * cos + dy * sin, ly: -dx * sin + dy * cos };
  }

  /**
   * Distance from a world point to the hull outline (0 when inside).
   */
  distanceToHull(px, py) {
    const { lx, ly } = this._toLocal(px, py);
    const ex = Math.max(0, Math.abs(lx) - this.length / 2);
    const ey = Math.max(0, Math.abs(ly) - this.width / 2);
    return Math.hypot(ex, ey);
  }

  /**
   * World-space push that moves a circle of `radius` at (px, py) out of the
   * hull along the shallowest axis, or null if they don't overlap.
   */
  pushOutVector(px, py, radius) {
    const { lx, ly } = this._toLocal(px, py);
    const penX = this.length / 2 + radius - Math.abs(lx);
    const penY = this.width / 2 + radius - Math.abs(ly);
    if (penX <= 0 || penY <= 0) {
      return null;
    }

    const localPush =
      penX < penY
        ? { x: Math.sign(lx || 1) * penX, y: 0 }
        : { x: 0, y: Math.sign(ly || 1) * penY };
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    return {
      x: localPush.x * cos - localPush.y * sin,
      y: localPush.x * sin + localPush.y * cos,
    };
  }

  /**
   * Candidate dismount points around the hull, nearest-side first.
   * @param {number} clearance - gap between hull and the dismounting entity
   */
  exitPoints(clearance) {
    const halfL = this.length / 2 + clearance;
    const halfW = this.width / 2 + clearance;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    return [
      [0, -halfW],
      [0, halfW],
      [-halfL, 0],
      [halfL, 0],
    ].map(([lx, ly]) => ({
      x: this.x + lx * cos - ly * sin,
      y: this.y + lx * sin + ly * cos,
    }));
  }

  /**
   * Elevate the gun toward a world point, clamped to the mount's limits.
   * Measured from the hull centre: the same origin the cannon's raycast uses,
   * so the round passes through the aimed point.
   * @param {number} px
   * @param {number} py
   * @param {number} height
   */
  aimGunAt(px, py, height) {
    const distance = Math.hypot(px - this.x, py - this.y);
    this.gunElevation = clamp(
      Math.atan2(height - this.muzzleHeight, distance),
      this.minGunElevation,
      this.maxGunElevation,
    );
  }

  /**
   * World position of a turret seat, following both hull and turret rotation.
   * @param {number} index
   * @returns {{ x: number, y: number, elevation: number }}
   */
  seatPosition(index) {
    const seat = this.seats[index];
    const pivotX = this.x + Math.cos(this.angle) * this.turretOffset;
    const pivotY = this.y + Math.sin(this.angle) * this.turretOffset;
    const cos = Math.cos(this.turretAngle);
    const sin = Math.sin(this.turretAngle);
    // "Left" of heading t is (sin t, -cos t) in map coordinates.
    return {
      x: pivotX + cos * seat.forward + sin * seat.left,
      y: pivotY + sin * seat.forward - cos * seat.left,
      elevation: seat.elevation,
    };
  }

  spawnMesh(group) {
    const root = new THREE.Group();
    this.buildModel(root);
    group.add(root);
    this.mesh = root;
  }

  /**
   * Sync the mesh with hull pose and turret aim.
   * Model space faces +Z; heading `a` in world maps to rotation.y = PI/2 - a.
   */
  updateMesh() {
    if (!this.mesh) {
      return;
    }
    this.mesh.position.set(this.x, 0, this.y);
    this.mesh.rotation.y = Math.PI / 2 - this.angle;
    if (this.turretPivot) {
      this.turretPivot.rotation.y = -(this.turretAngle - this.angle);
    }
    // Model +Z is the muzzle direction; a negative X rotation raises it.
    if (this.gunPivot) {
      this.gunPivot.rotation.x = -this.gunElevation;
    }
  }
}

export default Vehicle;
