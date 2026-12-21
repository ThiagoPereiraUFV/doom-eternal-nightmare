/**
 * Shotgun - Concrete Weapon Implementation
 * High damage, low fire rate, fires multiple pellets
 */

import { Weapon } from "../Weapon.js";
import { buildShotgun } from "../meshes/shotgun.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

/** Scale (units per mm) and position of the muzzle-forward model in view. */
const PLACEMENT = { scale: 0.0011, at: [0, 0.03, 0.0982] };

const SHOTGUN_CONFIG = {
  maxDistance: 30,
  falloffRange: 10,
  falloffMin: 0.2,
  damage: 15,
  magazineSize: 8,
  reserveAmmo: 24,
  fireRate: 800,
  spread: 0.3,
  fireType: "semi",
  pellets: 8,
  reloadTime: 2500,
  penetration: 0.5,
  bulletSpeed: 40,
  muzzleFlashIntensity: 1.5,
  recoil: 40,
  recoilDecay: 0.72,
  screenShake: 8,
  shell: {
    size: { radius: 0.018, height: 0.07 },
    speed: 0.1,
    variance: 0.06,
    material: "spent",
    offsetDistance: 0.26,
  },
  audio: {
    shoot: [
      {
        action: "noiseBurst",
        freq: 55,
        q: 0.5,
        filterType: "lowpass",
        vol: 0.9,
        attack: 0,
        decay: 0.18,
        dur: 0.22,
      },
      {
        action: "noiseBurst",
        freq: 100,
        q: 0.8,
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
        freq: 90,
        q: 3,
        filterType: "bandpass",
        vol: 0.55,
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
    basePosition: [0.17, -0.18, -0.45],
    baseRotationY: -0.09,
    adsOffset: [-0.17, 0.05, 0],
    adsRotation: -0.03,
    scale: 3.0,
    muzzleFlash: { intensity: 5.0 },
  },
};

export class Shotgun extends Weapon {
  constructor() {
    super("SHOTGUN", SHOTGUN_CONFIG);
  }

  /** Build the first-person mesh. */
  buildModel(group) {
    buildShotgun(group, PLACEMENT);
  }

  /**
   * Fire the shotgun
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

    const hits = [];
    const shotPitch = this._getShotPitch(player);

    // Fire multiple pellets
    for (let i = 0; i < this.pellets; i++) {
      const spreadAngle = (Math.random() - 0.5) * this.spread;
      const shotAngle = player.angle + spreadAngle;

      const hit = this._raycast(
        player.x,
        player.y,
        shotAngle,
        map,
        enemies,
        shotPitch,
      );
      if (hit.type !== "miss") {
        hits.push(hit);
      }
    }

    // Emit fire event
    eventManager?.emit("weaponFired", {
      weapon: this,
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

Shotgun.config = { type: "shotgun", ...SHOTGUN_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, Shotgun.config, Shotgun);

export default Shotgun;
