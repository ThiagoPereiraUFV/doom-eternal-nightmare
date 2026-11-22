/**
 * M4A1 - Concrete Weapon Implementation
 * Suppressed tactical carbine rendered from a GLB asset instead of
 * procedural geometry: quieter report, small flash, tight spread.
 */

import { Weapon } from "../Weapon.js";
import { loadGLTF } from "../../utils/loadGLTF.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../registry/EntityRegistry.js";

const MODEL_URL = "assets/models/weapons/m4a1.glb";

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
    adsOffset: [-0.19, 0.03, 0],
    adsRotation: 0.0,
    adsFOV: 24,
    muzzleFlash: { intensity: 1.5 },
    // The GLB is ~1.0 long with the muzzle on -Z and the bore at y≈0.06, much
    // bulkier than the procedural guns; scale/offset fit it to the same rig.
    modelScale: 0.6,
    modelOffset: [0, -0.03, -0.25],
  },
};

export class M4A1 extends Weapon {
  static _template = null;
  static _loading = null;

  constructor() {
    super("M4A1", M4A1_CONFIG);
  }

  /**
   * Load the GLB once; every instance clones the cached scene.
   * buildModel() is synchronous, so the factory awaits this before construction.
   */
  static preload() {
    this._loading ??= loadGLTF(MODEL_URL)
      .then((gltf) => {
        this._template = gltf.scene;
      })
      .catch((error) => {
        console.warn(`M4A1: failed to load ${MODEL_URL}`, error);
      });
    return this._loading;
  }

  buildModel(group, mat) {
    const template = M4A1._template;
    if (!template) {
      super.buildModel(group, mat);
      return;
    }

    const model = template.clone();
    model.scale.setScalar(this.render.modelScale);
    model.position.set(...this.render.modelOffset);
    group.add(model);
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
