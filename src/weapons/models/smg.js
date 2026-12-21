/**
 * SMG - Submachine Gun
 * High fire rate, moderate damage, large magazine
 */

import { Weapon } from "../Weapon.js";
import { buildSmg } from "../meshes/smg.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

/** Scale (units per mm) and position of the muzzle-forward model in view. */
const PLACEMENT = { scale: 0.0012, at: [0, 0.008, 0.1052] };

const SMG_CONFIG = {
  maxDistance: 45,
  raycastStep: 0.08,
  damage: 14,
  magazineSize: 35,
  reserveAmmo: 140,
  fireRate: 80,
  spread: 0.08,
  fireType: "auto",
  reloadTime: 1800,
  penetration: 0.8,
  bulletSpeed: 55,
  muzzleFlashIntensity: 0.7,
  recoil: 6,
  recoilDecay: 0.3,
  screenShake: 2,
  shell: {
    size: { radius: 0.011, height: 0.04 },
    speed: 0.085,
    variance: 0.05,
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
        vol: 0.4,
        attack: 0,
        decay: 0.18,
        dur: 0.22,
      },
      {
        action: "noiseBurst",
        freq: 240,
        q: 2.0,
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
        freq: 180,
        q: 3,
        filterType: "bandpass",
        vol: 0.2,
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
    basePosition: [0.13, -0.14, -0.4],
    baseRotationY: -0.08,
    adsOffset: [-0.13, 0.05, 0],
    adsRotation: -0.02,
    scale: 3.0,
    muzzleFlash: { intensity: 5.0 },
  },
};

export class SMG extends Weapon {
  constructor() {
    super("SMG", SMG_CONFIG);
  }

  /** Build the first-person mesh. */
  buildModel(group) {
    buildSmg(group, PLACEMENT);
  }

  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;
    this.consumeAmmo();

    const spreadAngle = (Math.random() - 0.5) * this.spread;
    const shotAngle = player.angle + spreadAngle;
    const shotPitch = this._getShotPitch(player);

    const hit = this._raycast(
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

SMG.config = { type: "smg", ...SMG_CONFIG };
EntityRegistry.register(ENTITY_CATEGORIES.WEAPON, SMG.config, SMG);

export default SMG;
