/**
 * Rifle - Concrete Weapon Implementation
 * High damage, high fire rate, low spread
 */

import { Weapon } from "../Weapon.js";
import { buildRifle } from "../meshes/rifle.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

/** Scale (units per mm) and position of the muzzle-forward model in view. */
const PLACEMENT = { scale: 0.00108, at: [0, 0.012, 0.0258] };

const RIFLE_CONFIG = {
  maxDistance: 60,
  falloffMin: 0.5,
  falloffScale: 2,
  damage: 30,
  magazineSize: 30,
  reserveAmmo: 90,
  fireRate: 150,
  spread: 0.02,
  reloadTime: 2000,
  fireType: "auto",
  penetration: 2,
  bulletSpeed: 70,
  muzzleFlashIntensity: 1.0,
  recoil: 12,
  recoilDecay: 0.3,
  screenShake: 3,
  shell: {
    size: { radius: 0.011, height: 0.055 },
    speed: 0.09,
    variance: 0.045,
    material: "spent",
    offsetDistance: 0.22,
  },
  audio: {
    shoot: [
      {
        action: "noiseBurst",
        freq: 55,
        q: 0.5,
        filterType: "lowpass",
        vol: 0.55,
        attack: 0,
        decay: 0.18,
        dur: 0.22,
      },
      {
        action: "noiseBurst",
        freq: 220,
        q: 1.8,
        filterType: "bandpass",
        vol: 0.5,
        attack: 0,
        decay: 0.08,
        dur: 0.12,
      },
      {
        action: "noiseBurst",
        freq: 2800,
        q: 0.6,
        filterType: "highpass",
        vol: 0.35,
        attack: 0,
        decay: 0.025,
        dur: 0.04,
      },
      {
        action: "noiseBurst",
        freq: 160,
        q: 3,
        filterType: "bandpass",
        vol: 0.28,
        attack: 0.01,
        decay: 0.35,
        dur: 0.45,
      },
      {
        action: "toneBurst",
        type: "sine",
        freq: 42,
        freqEnd: 22,
        vol: 0.3,
        decay: 0.18,
        dur: 0.22,
      },
    ],
  },
  render: {
    basePosition: [0.19, -0.155, -0.34],
    baseRotationY: -0.09,
    adsOffset: [-0.19, 0.05, 0],
    adsRotation: 0.0,
    adsFOV: 22,
    scale: 3.0,
    muzzleFlash: { intensity: 5.0 },
  },
};

export class Rifle extends Weapon {
  constructor() {
    super("RIFLE", RIFLE_CONFIG);
  }

  /** Build the first-person mesh. */
  buildModel(group) {
    buildRifle(group, PLACEMENT);
  }

  /**
   * Fire the rifle
   * @param {Object} context - Shooting context
   * @returns {Object} Fire result
   */
  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;

    // Consume ammo
    this.consumeAmmo();

    // Calculate shot direction with minimal spread
    const spreadAngle = (Math.random() - 0.5) * this.spread;
    const shotAngle = player.angle + spreadAngle;
    const shotPitch = this._getShotPitch(player);

    // Perform raycast with penetration
    const hits = this._penetratingRaycast(
      player.x,
      player.y,
      shotAngle,
      map,
      enemies,
      shotPitch,
    );

    // Emit fire event
    eventManager?.emit("weaponFired", {
      weapon: this,
      angle: shotAngle,
      pitch: shotPitch,
      hits,
    });

    return {
      success: true,
      hits,
      recoil: this.recoil,
      screenShake: this.screenShake,
    };
  }
}

Rifle.config = { type: "rifle", ...RIFLE_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, Rifle.config, Rifle);

export default Rifle;
