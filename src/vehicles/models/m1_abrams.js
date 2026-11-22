/**
 * M1 Abrams - main battle tank.
 * Rendered from a GLB; the turret is split from the hull at load time so it
 * can traverse independently.
 */

import * as THREE from "three";
import { Vehicle } from "../Vehicle.js";
import { TankCannon } from "../TankCannon.js";
import { loadGLTF } from "../../utils/loadGLTF.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

const MODEL_URL = "assets/models/vehicles/m1_abrams.glb";

// The GLB is normalised to ~1 unit long (gun forward along +Z, tracks at
// y = -0.177). World scale is ~1.6 m per unit (eye height 1.0, 1.1-unit
// zombies, 2-unit walls), and the real tank is 9.77 m long gun-forward, so
// 9.77 / 1.6 / 0.986 ≈ 6.19. That yields a 2.46-unit (3.9 m) hull width and a
// 1.6-unit (2.55 m) turret roof, matching the real 3.66 m / 2.44 m closely.
const MODEL_SCALE = 6.19;
const MODEL_TRACK_BOTTOM_Y = -0.177;
// Hull spans z -0.494..+0.327 in model space; recentre so the collision box
// (which ignores the gun barrel) is centred on the vehicle position.
const MODEL_HULL_CENTER_Z = -0.0835;

// Turret/hull split, in model space, tuned by inspecting the mesh: the
// turret sits above y ≈ 0 except at the rear, where the engine deck rises
// under the bustle, so the cut line slopes up behind z = -0.22.
const TURRET_SPLIT = {
  minY: -0.003,
  rearSlopeStartZ: -0.22,
  rearSlope: 0.4,
  rearLimitZ: -0.335,
};
const TURRET_PIVOT_Z = -0.05;

// Commander's cupola and loader's hatch, measured from a top-down render in
// model space (x = model left, z = forward).
const HATCHES = [
  { x: 0.068, z: -0.023 },
  { x: -0.055, z: -0.01 },
];
// Riders stand in the hatch with shoulders at the turret roof (y = 1.59
// world); any higher and the 1.28-tall marines poke through the 2.0 ceiling.
const HATCH_RIDER_ELEVATION = 0.7;
const MATERIAL_METALNESS = 0.25;

const ABRAMS_CONFIG = {
  length: 0.821 * MODEL_SCALE,
  width: 0.398 * MODEL_SCALE,
  maxSpeed: 4.5,
  maxReverseSpeed: 2,
  acceleration: 3,
  drag: 5,
  turnRate: 0.9,
  turretOffset: (TURRET_PIVOT_Z - MODEL_HULL_CENTER_Z) * MODEL_SCALE,
  seats: HATCHES.map(({ x, z }) => ({
    forward: (z - TURRET_PIVOT_Z) * MODEL_SCALE,
    left: x * MODEL_SCALE,
    elevation: HATCH_RIDER_ELEVATION,
  })),
  cannon: {
    maxDistance: 40,
    damage: 250,
    splashRadius: 2,
    // The loader's cycle time is the rate of fire; there is no magazine swap.
    magazineSize: 40,
    reserveAmmo: 0,
    fireRate: 2500,
    reloadTime: 0,
    spread: 0.004,
    fireType: "semi",
    recoil: 0,
    screenShake: 18,
    shell: null,
    audio: {
      shoot: [
        {
          action: "noiseBurst",
          freq: 30,
          q: 0.4,
          filterType: "lowpass",
          vol: 1.0,
          attack: 0,
          decay: 0.5,
          dur: 0.6,
        },
        {
          action: "toneBurst",
          type: "sine",
          freq: 45,
          freqEnd: 18,
          vol: 0.6,
          attack: 0,
          decay: 0.45,
          dur: 0.55,
        },
        {
          action: "noiseBurst",
          freq: 900,
          q: 0.7,
          filterType: "bandpass",
          vol: 0.5,
          attack: 0,
          decay: 0.08,
          dur: 0.12,
        },
      ],
    },
    render: { adsFOV: 30 },
  },
};

function isTurretTriangle(x, y, z) {
  const { minY, rearSlopeStartZ, rearSlope, rearLimitZ } = TURRET_SPLIT;
  const cutY = minY + Math.max(0, rearSlopeStartZ - z) * rearSlope;
  return y > cutY && z > rearLimitZ;
}

/**
 * Partition the single fused mesh into hull and turret geometries that share
 * the same vertex buffers but use separate index lists.
 * @param {THREE.BufferGeometry} geometry
 * @param {THREE.Matrix4} toModelSpace - the build step quantizes positions
 *   and stores the dequantizing transform on the node; split thresholds are
 *   in original model space, so centroids go through it first.
 */
function splitTurret(geometry, toModelSpace) {
  const pos = geometry.attributes.position;
  const index = geometry.index.array;
  const hull = [];
  const turret = [];
  const centroid = new THREE.Vector3();

  for (let i = 0; i < index.length; i += 3) {
    const a = index[i];
    const b = index[i + 1];
    const c = index[i + 2];
    centroid
      .set(
        (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3,
        (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3,
        (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3,
      )
      .applyMatrix4(toModelSpace);
    (isTurretTriangle(centroid.x, centroid.y, centroid.z) ? turret : hull).push(
      a,
      b,
      c,
    );
  }

  const withIndex = (indices) => {
    const g = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      g.setAttribute(name, attr);
    }
    g.setIndex(indices);
    return g;
  };
  return { hull: withIndex(hull), turret: withIndex(turret) };
}

export class M1Abrams extends Vehicle {
  static _template = null;
  static _loading = null;

  constructor(x, y, angle = 0) {
    super("M1 ABRAMS", x, y, angle, ABRAMS_CONFIG);
    this.weapon = new TankCannon("M1 ABRAMS 120MM", ABRAMS_CONFIG.cannon);
    this.turretPivot = null;
  }

  static preload() {
    this._loading ??= loadGLTF(MODEL_URL)
      .then((gltf) => {
        const source = gltf.scene.getObjectByProperty("isMesh", true);
        source.updateWorldMatrix(true, false);
        // The asset ships metalness 1.0; with no environment map in the
        // scene, fully metallic surfaces reflect nothing and render black.
        source.material.metalness = MATERIAL_METALNESS;
        this._template = {
          ...splitTurret(source.geometry, source.matrixWorld),
          material: source.material,
          meshTransform: source.matrixWorld.clone(),
        };
      })
      .catch((error) => {
        console.warn(`M1Abrams: failed to load ${MODEL_URL}`, error);
      });
    return this._loading;
  }

  buildModel(group) {
    const template = M1Abrams._template;
    if (!template) {
      this._buildFallbackModel(group);
      return;
    }

    const model = new THREE.Group();
    model.scale.setScalar(MODEL_SCALE);
    model.position.set(
      0,
      -MODEL_TRACK_BOTTOM_Y * MODEL_SCALE,
      -MODEL_HULL_CENTER_Z * MODEL_SCALE,
    );
    const hull = new THREE.Mesh(template.hull, template.material);
    hull.applyMatrix4(template.meshTransform);
    model.add(hull);

    this.turretPivot = new THREE.Group();
    this.turretPivot.position.z = TURRET_PIVOT_Z;
    const turret = new THREE.Mesh(template.turret, template.material);
    turret.applyMatrix4(template.meshTransform);
    turret.position.z -= TURRET_PIVOT_Z;
    this.turretPivot.add(turret);
    model.add(this.turretPivot);

    group.add(model);
  }

  // Keeps the tank drivable (and visible) if the GLB fails to load.
  _buildFallbackModel(group) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a7a5a });
    const hullHeight = 1.1;
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(this.width, hullHeight, this.length),
      mat,
    );
    hull.position.y = hullHeight / 2;
    group.add(hull);

    this.turretPivot = new THREE.Group();
    this.turretPivot.position.y = hullHeight;
    const turret = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 2.6), mat);
    turret.position.y = 0.25;
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 3), mat);
    barrel.position.set(0, 0.25, 2.8);
    this.turretPivot.add(turret, barrel);
    group.add(this.turretPivot);
  }
}

M1Abrams.config = { type: "m1_abrams", ...ABRAMS_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.VEHICLE, M1Abrams.config, M1Abrams);

export default M1Abrams;
