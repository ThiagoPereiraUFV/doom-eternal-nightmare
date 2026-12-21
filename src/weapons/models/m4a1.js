/**
 * M4A1 - Concrete Weapon Implementation
 * Suppressed tactical carbine: quieter report, small flash, tight spread.
 */

import { Weapon } from "../Weapon.js";
import { buildM4a1 } from "../meshes/m4a1.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

/** Scale (units per mm) and position of the muzzle-forward model in view. */
const PLACEMENT = { scale: 0.001, at: [0, 0.006, 0.072] };

const M4A1_CONFIG = {
  maxDistance: 60,
  falloffMin: 0.5,
  falloffScale: 2,
  damage: 26,
  magazineSize: 30,
  reserveAmmo: 120,
  fireRate: 110,
  spread: 0.015,
  reloadTime: 2200,
  fireType: "auto",
  penetration: 2,
  bulletSpeed: 75,
  muzzleFlashIntensity: 0.4,
  recoil: 9,
  recoilDecay: 0.32,
  screenShake: 2,
  shell: {
    size: { radius: 0.011, height: 0.055 },
    speed: 0.09,
    variance: 0.045,
    material: "spent",
    offsetDistance: 0.22,
  },
  audio: {
    // Suppressed: no low boom, a muffled thump plus the action's mechanical click.
    shoot: [
      {
        action: "noiseBurst",
        freq: 420,
        q: 1.2,
        filterType: "bandpass",
        vol: 0.35,
        attack: 0,
        decay: 0.06,
        dur: 0.09,
      },
      {
        action: "noiseBurst",
        freq: 1800,
        q: 0.8,
        filterType: "highpass",
        vol: 0.12,
        attack: 0,
        decay: 0.02,
        dur: 0.03,
      },
      {
        action: "toneBurst",
        type: "square",
        freq: 900,
        freqEnd: 600,
        vol: 0.06,
        decay: 0.015,
        dur: 0.02,
      },
    ],
  },
  render: {
    basePosition: [0.19, -0.155, -0.34],
    baseRotationY: -0.09,
    // Brings the holographic reticle onto the centre of the screen.
    adsOffset: [-0.19, 0.077, 0],
    adsRotation: 0.0,
    adsFOV: 24,
    muzzleFlash: { intensity: 1.5 },
  },
};

export class M4A1 extends Weapon {
  constructor() {
    super("M4A1", M4A1_CONFIG);
  }

  /** Build the first-person mesh. */
  buildModel(group) {
    buildM4a1(group, PLACEMENT);
  }

  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;

    this.consumeAmmo();

    const shotAngle = player.angle + (Math.random() - 0.5) * this.spread;
    const shotPitch = this._getShotPitch(player);

    const hits = this._penetratingRaycast(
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

M4A1.config = { type: "m4a1", ...M4A1_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, M4A1.config, M4A1);

export default M4A1;
