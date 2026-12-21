/**
 * Kit — hard-surface modelling helpers. Parts are collected per material,
 * given crease-aware normals and box-projected UVs, then merged so a model
 * costs one draw call per material.
 *
 * Coordinates are whatever unit the model is authored in (millimetres for
 * firearms, metres for the tank). "f" is the forward distance: the muzzle of
 * a gun points at -Z, so z = -f.
 */

import * as THREE from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  toCreasedNormals,
} from "three/addons/utils/BufferGeometryUtils.js";

const CREASE = THREE.MathUtils.degToRad(38);

/** Planar UVs chosen per face from its dominant axis. */
export function boxUVs(geometry, tile) {
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const e = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(e.subVectors(a, b));
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    [a, b, c].forEach((p, k) => {
      let u = p.x;
      let v = p.y;
      if (ax >= ay && ax >= az) {
        u = p.z;
      } else if (ay >= az) {
        v = p.z;
      }
      uv[(i + k) * 2] = u / tile;
      uv[(i + k) * 2 + 1] = v / tile;
    });
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

export class Kit {
  /**
   * @param {object} [options]
   * @param {number} [options.tile] - size of one texture repeat, in model units
   * @param {number} [options.unit] - model units per metre (for normal creasing)
   */
  constructor({ tile = 60, unit = 1000 } = {}) {
    this.tile = tile;
    this.unit = unit;
    this._parts = new Map();
  }

  /**
   * Add any geometry with an optional transform.
   * @param {THREE.BufferGeometry} geometry
   * @param {THREE.Material} material
   * @param {{ at?: number[], rot?: number[], scale?: number[] }} [t]
   */
  add(geometry, material, { at, rot, scale } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute("uv");
    g.clearGroups();
    if (scale) {
      g.scale(...scale);
    }
    if (rot) {
      g.applyQuaternion(
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      );
    }
    if (at) {
      g.translate(...at);
    }
    // toCreasedNormals welds on a fixed 0.01 grid; work in millimetres.
    const mm = 1000 / this.unit;
    g.scale(mm, mm, mm);
    g = toCreasedNormals(g, CREASE);
    g.scale(1 / mm, 1 / mm, 1 / mm);
    boxUVs(g, this.tile);
    if (!this._parts.has(material)) {
      this._parts.set(material, []);
    }
    this._parts.get(material).push(g);
    return this;
  }

  /** Ready-made geometries for {@link Kit#add}. */
  get Sphere() {
    return THREE.SphereGeometry;
  }

  get Torus() {
    return THREE.TorusGeometry;
  }

  /** Faceted solid wrapping a set of [x, y, z] points (armour, housings). */
  hull(points, material) {
    return this.add(
      new ConvexGeometry(points.map((p) => new THREE.Vector3(...p))),
      material,
    );
  }

  /** Box with rounded edges, centred on `at`. */
  box(w, h, d, material, at, { r, rot } = {}) {
    const radius = r ?? Math.min(w, h, d) * 0.12;
    return this.add(new RoundedBoxGeometry(w, h, d, 2, radius), material, {
      at,
      rot,
    });
  }

  /**
   * Extrude a side profile across X with bevelled edges.
   * @param {Array} points - [f, y] corners; [cf, cy, f, y] adds a curve
   * @param {number} width - total thickness along X
   * @param {THREE.Material} material
   * @param {{ x?: number, bevel?: number, holes?: Array }} [options]
   */
  profile(points, width, material, { x = 0, bevel, holes = [] } = {}) {
    const trace = (path, pts) => {
      path.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) {
        if (p.length === 4) {
          path.quadraticCurveTo(...p);
        } else {
          path.lineTo(...p);
        }
      }
      path.closePath();
      return path;
    };
    const shape = trace(new THREE.Shape(), points);
    shape.holes = holes.map((h) => trace(new THREE.Path(), h));
    const b = bevel ?? width * 0.14;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: width - 2 * b,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: -b,
      bevelSegments: 2,
      curveSegments: 8,
    });
    geometry.translate(0, 0, -(width - 2 * b) / 2);
    geometry.rotateY(Math.PI / 2);
    geometry.translate(x, 0, 0);
    return this.add(geometry, material);
  }

  /**
   * Turn a [f, radius] outline around an axis parallel to the bore.
   * List points with f increasing along the outside; come back along the
   * inside to make a hollow part.
   */
  lathe(outline, material, { x = 0, y = 0, segments = 24, squash } = {}) {
    const geometry = new THREE.LatheGeometry(
      outline.map(([f, r]) => new THREE.Vector2(r, f)),
      segments,
    );
    geometry.rotateX(-Math.PI / 2);
    return this.add(geometry, material, {
      scale: squash ? [squash[0], squash[1], 1] : undefined,
      at: [x, y, 0],
    });
  }

  /** Solid of revolution standing on +Y, hanging down from `at`. */
  post(outline, material, at) {
    const geometry = new THREE.LatheGeometry(
      outline.map(([d, r]) => new THREE.Vector2(r, -d)).reverse(),
      24,
    );
    return this.add(geometry, material, { at });
  }

  /** Solid rod along the bore axis from f0 to f1, with chamfered ends. */
  rod(f0, f1, radius, material, options = {}) {
    const c = Math.min(radius * 0.15, (f1 - f0) * 0.2);
    return this.lathe(
      [
        [f0, 0],
        [f0, radius - c],
        [f0 + c, radius],
        [f1 - c, radius],
        [f1, radius - c],
        [f1, 0],
      ],
      material,
      options,
    );
  }

  /** Hollow tube along the bore axis. */
  tube(f0, f1, outer, inner, material, options = {}) {
    const c = (outer - inner) * 0.25;
    return this.lathe(
      [
        [f0, inner],
        [f0, outer - c],
        [f0 + c, outer],
        [f1 - c, outer],
        [f1, outer - c],
        [f1, inner],
        [f0, inner],
      ],
      material,
      options,
    );
  }

  /** Cylinder (optionally tapered) between two points. */
  cyl(from, to, r0, material, r1 = r0, segments = 16) {
    const a = new THREE.Vector3(...from);
    const d = new THREE.Vector3(...to).sub(a);
    const length = d.length();
    const geometry = new THREE.CylinderGeometry(r1, r0, length, segments);
    geometry.translate(0, length / 2, 0);
    geometry.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.normalize(),
      ),
    );
    return this.add(geometry, material, { at: from });
  }

  /** Round wire/hose through a list of [x, y, z] points. */
  wire(points, radius, material, segments = 24) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
    );
    return this.add(
      new THREE.TubeGeometry(curve, segments, radius, 8, false),
      material,
    );
  }

  /** Picatinny rail: a dovetail base with regularly slotted teeth. */
  rail(f0, f1, y, material, { width = 21, pitch = 10, x = 0, roll = 0 } = {}) {
    const local = new Kit({ tile: this.tile, unit: this.unit });
    local.box(width * 0.74, 3.2, f1 - f0, material, [0, 1.6, -(f0 + f1) / 2], {
      r: 0.6,
    });
    for (let f = f0; f + pitch * 0.53 <= f1; f += pitch) {
      local.box(
        width,
        3,
        pitch * 0.53,
        material,
        [0, 4.4, -(f + pitch * 0.265)],
        { r: 0.7 },
      );
    }
    const q = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      roll,
    );
    for (const [m, list] of local._parts) {
      for (const g of list) {
        g.applyQuaternion(q);
        g.translate(x, y, 0);
        if (!this._parts.has(m)) {
          this._parts.set(m, []);
        }
        this._parts.get(m).push(g);
      }
    }
    return this;
  }

  /**
   * Merge the collected parts into one mesh per material inside `group`.
   * @param {THREE.Group} [group]
   * @param {{ scale?: number, at?: number[] }} [t] - applied to the geometry
   */
  build(group = new THREE.Group(), { scale = 1, at = [0, 0, 0] } = {}) {
    for (const [material, list] of this._parts) {
      const geometry = mergeGeometries(list);
      geometry.scale(scale, scale, scale);
      geometry.translate(...at);
      group.add(new THREE.Mesh(geometry, material));
    }
    this._parts = new Map();
    return group;
  }
}
