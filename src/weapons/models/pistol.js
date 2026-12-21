/**
 * Pistol - Concrete Weapon Implementation
 * Balanced weapon with moderate damage and fire rate
 */

import { Weapon } from "../Weapon.js";
import { buildPistol } from "../meshes/pistol.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

/** Scale (units per mm) and position of the muzzle-forward model in view. */
const PLACEMENT = { scale: 0.00205, at: [0, 0.005, 0.1164] };

const PISTOL_CONFIG = {
  maxDistance: 50,
  damage: 20,
  magazineSize: 12,
  reserveAmmo: 48,
  fireRate: 250,
  spread: 0.05,
  reloadTime: 1500,
  fireType: "semi",
  penetration: 1,
  bulletSpeed: 50,
  muzzleFlashIntensity: 0.8,
  recoil: 25,
  recoilDecay: 0.78,
  screenShake: 5,
  shell: {
    size: { radius: 0.011, height: 0.04 },
    speed: 0.08,
    variance: 0.04,
    material: "spent",
    offsetDistance: 0.2,
  },
  audio: {
    shoot: [
      {
        action: "noiseBurst",
        freq: 55,
        q: 0.5,
        filterType: "lowpass",
        vol: 0.7,
        attack: 0,
        decay: 0.18,
        dur: 0.22,
      },
      {
        action: "noiseBurst",
        freq: 160,
        q: 1.2,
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
        freq: 110,
        q: 3,
        filterType: "bandpass",
        vol: 0.38,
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
    basePosition: [0.14, -0.14, -0.4],
    baseRotationY: -0.08,
    adsOffset: [-0.14, 0.05, 0],
    adsRotation: -0.02,
    scale: 3.0,
    muzzleFlash: { intensity: 5.0 },
  },
};

export class Pistol extends Weapon {
  constructor() {
    super("PISTOL", PISTOL_CONFIG);
  }

  /** Build the first-person mesh. */
  buildModel(group) {
    buildPistol(group, PLACEMENT);
  }

  /**
   * Fire the pistol
   * @param {Object} context - Shooting context {player, enemies, map, audioSystem, eventManager}
   * @returns {Object} Fire result
   */
  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;

    // Consume ammo
    this.consumeAmmo();

    // Calculate shot direction with spread
    const spreadAngle = (Math.random() - 0.5) * this.spread;
    const shotAngle = player.angle + spreadAngle;
    const shotPitch = this._getShotPitch(player);

    // Perform raycast to find hit
    const hit = this._raycast(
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
      hit,
    });

    return {
      success: true,
      hit,
      recoil: this.recoil,
      screenShake: this.screenShake,
    };
  }
}

Pistol.config = { type: "pistol", ...PISTOL_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, Pistol.config, Pistol);

export default Pistol;
