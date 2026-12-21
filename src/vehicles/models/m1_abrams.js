/**
 * M1 Abrams - main battle tank.
 * The turret traverses and the gun elevates independently of the hull.
 */

import * as THREE from "three";
import { Vehicle } from "../Vehicle.js";
import { TankCannon } from "../TankCannon.js";
import { buildAbrams, HATCHES } from "./abramsMesh.js";
import { GameConfig } from "../../config/GameConfig.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

// World scale is ~1.6 m per unit (eye height 1.0, 1.1-unit zombies, 2-unit
// walls), so the 9.77 m gun-forward tank is about 6.1 units long.
const HULL_LENGTH = 5.08;
const HULL_WIDTH = 2.46;
const TURRET_PIVOT_Z = 0.207;
// Trunnion inside the mantlet, on the bore axis, and the muzzle end.
const TRUNNION = { y: 1.263, z: 1.136, tipZ: 3.57, tipRadius: 0.059 };
const MUZZLE_HEIGHT = TRUNNION.y;
const CEILING_CLEARANCE = 0.03;

/**
 * Highest elevation that keeps the muzzle under the ceiling. The real M1A1
 * goes to +20°, but with a 2.4-unit barrel pivoting 1.26 up, anything past
 * ~15° pushes the tip through the 2.0 ceiling.
 */
function maxElevationUnderCeiling() {
  const barrelLength = TRUNNION.tipZ - TRUNNION.z;
  const headroom =
    GameConfig.MAP.CEILING_HEIGHT -
    MUZZLE_HEIGHT -
    TRUNNION.tipRadius -
    CEILING_CLEARANCE;
  return Math.asin(headroom / barrelLength);
}

// M1A1 depression is -10°; elevation is capped by the ceiling (see above).
const GUN_ELEVATION_LIMITS = {
  min: -0.1745,
  max: Math.min(0.349, maxElevationUnderCeiling()),
};

// Riders stand in the hatch with shoulders at the turret roof (y = 1.59
// world); any higher and the 1.28-tall marines poke through the 2.0 ceiling.
const HATCH_RIDER_ELEVATION = 0.7;

const ABRAMS_CONFIG = {
  length: HULL_LENGTH,
  width: HULL_WIDTH,
  maxSpeed: 4.5,
  maxReverseSpeed: 2,
  acceleration: 3,
  drag: 5,
  turnRate: 0.9,
  turretOffset: TURRET_PIVOT_Z,
  minGunElevation: GUN_ELEVATION_LIMITS.min,
  maxGunElevation: GUN_ELEVATION_LIMITS.max,
  muzzleHeight: MUZZLE_HEIGHT,
  seats: HATCHES.map(({ x, z }) => ({
    forward: z - TURRET_PIVOT_Z,
    left: x,
    elevation: HATCH_RIDER_ELEVATION,
  })),
  cannon: {
    maxDistance: 40,
    shotOriginHeight: MUZZLE_HEIGHT,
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

export class M1Abrams extends Vehicle {
  static _template = null;

  constructor(x, y, angle = 0) {
    super("M1 ABRAMS", x, y, angle, ABRAMS_CONFIG);
    this.weapon = new TankCannon("M1 ABRAMS 120MM", ABRAMS_CONFIG.cannon);
    this.turretPivot = null;
    this.gunPivot = null;
  }

  buildModel(group) {
    M1Abrams._template ??= buildAbrams(TRUNNION);
    const { hull, turret, gun } = M1Abrams._template;
    group.add(hull.clone());

    this.turretPivot = new THREE.Group();
    this.turretPivot.position.z = TURRET_PIVOT_Z;
    const turretMesh = turret.clone();
    turretMesh.position.z = -TURRET_PIVOT_Z;
    this.turretPivot.add(turretMesh);
    group.add(this.turretPivot);

    // The gun's vertices are in vehicle coordinates; offset them back so
    // they stay put while the pivot sits on the trunnion.
    this.gunPivot = new THREE.Group();
    this.gunPivot.position.set(0, TRUNNION.y, TRUNNION.z - TURRET_PIVOT_Z);
    const gunMesh = gun.clone();
    gunMesh.position.set(0, -TRUNNION.y, -TRUNNION.z);
    this.gunPivot.add(gunMesh);
    this.turretPivot.add(this.gunPivot);
  }
}

M1Abrams.config = { type: "m1_abrams", ...ABRAMS_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.VEHICLE, M1Abrams.config, M1Abrams);

export default M1Abrams;
