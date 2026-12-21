/**
 * SniperRifle - Long-range precision weapon
 * Very high damage, low fire rate, high penetration, scope zoom
 */

import { Weapon } from "../Weapon.js";
import { buildSniper } from "../meshes/sniper.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

/** Scale (units per mm) and position of the muzzle-forward model in view. */
const PLACEMENT = { scale: 0.0012, at: [0, 0.014, 0.096] };

const SNIPER_CONFIG = {
  maxDistance: 80,
  raycastStep: 0.05,
  falloffMin: 1.0,
  damage: 120,
  magazineSize: 5,
  reserveAmmo: 20,
  fireRate: 1200,
  spread: 0.002,
  fireType: "manual",
  reloadTime: 3000,
  penetration: 5,
  bulletSpeed: 200,
  muzzleFlashIntensity: 2.0,
  recoil: 60,
  recoilDecay: 0.68,
  screenShake: 12,
  shell: {
    size: { radius: 0.011, height: 0.055 },
    speed: 0.095,
    variance: 0.05,
    material: "spent",
    offsetDistance: 0.24,
  },
  audio: {
    shoot: [
      {
        action: "noiseBurst",
        freq: 50,
        q: 0.4,
        filterType: "lowpass",
        vol: 1.0,
        attack: 0,
        decay: 0.22,
        dur: 0.28,
      },
      {
        action: "noiseBurst",
        freq: 3500,
        q: 0.5,
        filterType: "highpass",
        vol: 0.5,
        attack: 0,
        decay: 0.04,
        dur: 0.06,
      },
      {
        action: "noiseBurst",
        freq: 120,
        q: 2,
        filterType: "bandpass",
        vol: 0.65,
        attack: 0.01,
        decay: 0.55,
        dur: 0.65,
      },
      {
        action: "toneBurst",
        type: "sine",
        freq: 38,
        freqEnd: 18,
        vol: 0.4,
        decay: 0.3,
        dur: 0.36,
      },
      {
        action: "noiseBurst",
        freq: 80,
        q: 1,
        filterType: "lowpass",
        vol: 0.22,
        attack: 0,
        decay: 0.3,
        dur: 0.38,
        offset: 0.14,
      },
      {
        action: "noiseBurst",
        freq: 70,
        q: 1,
        filterType: "lowpass",
        vol: 0.1,
        attack: 0,
        decay: 0.25,
        dur: 0.32,
        offset: 0.3,
      },
    ],
  },
  render: {
    basePosition: [0.22, -0.16, -0.45],
    baseRotationY: -0.09,
    adsOffset: [-0.22, 0.06, 0],
    adsRotation: 0.0,
    adsFOV: 22,
    scale: 3.0,
    muzzleFlash: { intensity: 8.0 },
  },
};

export class SniperRifle extends Weapon {
  constructor() {
    super("SNIPER", SNIPER_CONFIG);
  }

  /** Build the first-person mesh. */
  buildModel(group) {
    buildSniper(group, PLACEMENT);
  }

  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;
    this.consumeAmmo();

    const shotAngle = player.angle + (Math.random() - 0.5) * this.spread;
    const shotPitch = this._getShotPitch(player);
    // Sniper penetrates multiple enemies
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

    return {
      success: true,
      hits: allHits,
      hit: allHits[0] ?? { type: "miss" },
      recoil: this.recoil,
      screenShake: this.screenShake,
    };
  }
}

SniperRifle.config = { type: "sniper", ...SNIPER_CONFIG };
EntityRegistry.register(
  ENTITY_CATEGORIES.WEAPON,
  SniperRifle.config,
  SniperRifle,
);

export default SniperRifle;
