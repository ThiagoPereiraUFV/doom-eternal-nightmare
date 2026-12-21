/**
 * PlasmaGun - Energy weapon
 * High penetration, sci-fi feel, moderate fire rate, no falloff damage
 */

import { Weapon } from "../Weapon.js";
import { buildPlasma } from "../meshes/plasma.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

/** Scale (units per mm) and position of the muzzle-forward model in view. */
const PLACEMENT = { scale: 0.00112, at: [0, 0.004, 0.0528] };

const PLASMA_CONFIG = {
  maxDistance: 60,
  raycastStep: 0.08,
  falloffMin: 1.0,
  wallPenetrationCost: 2,
  damage: 45,
  magazineSize: 40,
  reserveAmmo: 160,
  fireRate: 120,
  spread: 0.03,
  reloadTime: 2200,
  penetration: 4,
  bulletSpeed: 80,
  muzzleFlashIntensity: 1.8,
  recoil: 5,
  recoilDecay: 0.3,
  screenShake: 2,
  fireType: "auto",
  audio: {
    shoot: [
      {
        action: "toneBurst",
        type: "sawtooth",
        freq: 440,
        freqEnd: 180,
        vol: 0.35,
        attack: 0,
        decay: 0.12,
        dur: 0.16,
      },
      {
        action: "noiseBurst",
        freq: 3200,
        q: 4,
        filterType: "bandpass",
        vol: 0.25,
        attack: 0,
        decay: 0.06,
        dur: 0.1,
      },
      {
        action: "toneBurst",
        type: "sine",
        freq: 880,
        freqEnd: 220,
        vol: 0.2,
        attack: 0,
        decay: 0.18,
        dur: 0.22,
      },
    ],
  },
  render: {
    basePosition: [0.15, -0.145, -0.32],
    baseRotationY: -0.08,
    adsOffset: [-0.15, 0.05, 0],
    adsRotation: -0.02,
    scale: 3.0,
    muzzleFlash: { intensity: 6.0, color: 0x00aaff, duration: 0.08 },
  },
};

export class PlasmaGun extends Weapon {
  constructor() {
    super("PLASMA", PLASMA_CONFIG);
  }

  /** Build the first-person mesh. */
  buildModel(group) {
    buildPlasma(group, PLACEMENT);
  }

  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;
    this.consumeAmmo();

    const shotAngle = player.angle + (Math.random() - 0.5) * this.spread;
    const shotPitch = this._getShotPitch(player);
    const allHits = this._penetratingRaycast(
      player.x,
      player.y,
      shotAngle,
      map,
      enemies,
      shotPitch,
    );

    eventManager?.emit("weaponFired", {
      weapon: this,
      angle: shotAngle,
      pitch: shotPitch,
      hits: allHits,
    });
    // No shell ejection — energy weapon

    return {
      success: true,
      hits: allHits,
      hit: allHits[0] ?? { type: "miss" },
      recoil: this.recoil,
      screenShake: this.screenShake,
    };
  }
}

PlasmaGun.config = { type: "plasma", ...PLASMA_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, PlasmaGun.config, PlasmaGun);

export default PlasmaGun;
