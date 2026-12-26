/**
 * Renderer System — Three.js 3D Edition
 * True 3D rendering with instanced geometry, 3D enemy models,
 * first-person weapon meshes, and dynamic lighting.
 * Following SRP — only rendering logic.
 */

import * as THREE from "three";
import { GameConfig } from "../config/GameConfig.js";
import { clamp, lerp } from "../utils/MathUtils.js";
import { chaseCameraPose } from "../vehicles/chaseCamera.js";
import { EnemyFactory } from "../entities/enemies/EnemyFactory.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../registry/EntityRegistry.js";
import { RayCaster } from "../map/RayCaster.js";
import { FriendlyBot } from "../entities/bots/FriendlyBot.js";
import { createMarineMaterials } from "../entities/bots/marineMesh.js";
import { gunMaterials } from "../models/gunMaterials.js";
import { applyStudioLook } from "./look.js";
import { MapRenderer } from "./MapRenderer.js";
import { BloodSystem } from "../systems/BloodSystem.js";
import { ShellSystem } from "../systems/ShellSystem.js";
import { ExplosionSystem } from "../systems/ExplosionSystem.js";
import { DeathAnimationSystem } from "../systems/DeathAnimationSystem.js";

/** Lit surfaces need more fill than the difficulty presets were tuned for. */
const AMBIENT_GAIN = 4.5;

/** Widest an enemy or marine gets either side of its position, in tiles. */
const BODY_HALF_WIDTH = 0.45;

export class Renderer {
  constructor(canvas, _weaponCanvas, _resourceManager) {
    this.canvas = canvas;
    this.aimFocusOverlay = document.getElementById("aimFocusOverlay");
    this._adsVisualState = { aiming: false, profile: null };

    // ─── WebGL Renderer ───────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = false;

    // ─── Main Scene ───────────────────────────────────────────────
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a0a18, 0.06);

    // ─── First-Person Camera ──────────────────────────────────────
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.05,
      60,
    );
    this.camera.rotation.order = "YXZ";

    // ─── Weapon Scene (no fog, renders on top) ────────────────────
    this.weaponScene = new THREE.Scene();
    this.weaponCamera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.01,
      10,
    );

    // ─── Scene groups ─────────────────────────────────────────────
    this.enemiesGroup = new THREE.Group();
    this.scene.add(this.enemiesGroup);

    // ─── Friendly bot group ───────────────────────────────────────
    this.botsGroup = new THREE.Group();
    this.scene.add(this.botsGroup);

    // ─── Vehicle group ────────────────────────────────────────────
    this.vehiclesGroup = new THREE.Group();
    this.scene.add(this.vehiclesGroup);

    // ─── Weapon model ─────────────────────────────────────────────
    this.weaponGroup = new THREE.Group();
    this.weaponScene.add(this.weaponGroup);
    this._currentWeaponType = null;

    // ─── Muzzle flash ─────────────────────────────────────────────
    this.muzzleFlashLight = new THREE.PointLight(0xff9922, 0, 5);
    this.muzzleFlashLight.position.set(0, 0, -0.5);
    this.weaponScene.add(this.muzzleFlashLight);

    // ─── Subsystems ───────────────────────────────────────────────
    this.mapRenderer = new MapRenderer(this.scene);
    this.bloodSystem = new BloodSystem(this.scene);
    this.shellSystem = new ShellSystem(this.scene);
    this.explosionSystem = new ExplosionSystem(this.scene);
    this.deathSystem = new DeathAnimationSystem(this.scene);

    // ─── Setup ────────────────────────────────────────────────────
    applyStudioLook(this.renderer, this.scene, 0.22);
    applyStudioLook(this.renderer, this.weaponScene, 0.75);
    this._setupLighting();
    this._buildMaterials();

    window.addEventListener("resize", () => this._onResize());
  }

  // ═══════════════════════════════════════════════════════════════
  // Lighting
  // ═══════════════════════════════════════════════════════════════

  _setupLighting() {
    // Dungeon ambient — dim but visible
    this._ambientLight = new THREE.AmbientLight(0x56657a, 1.2 * AMBIENT_GAIN);
    this.scene.add(this._ambientLight);

    // Player flashlight — follows camera each frame
    this.playerLight = new THREE.SpotLight(
      0xfff0dd,
      3.5,
      18,
      Math.PI * 0.28,
      0.4,
      1.2,
    );
    this.playerLight.position.set(0, 0.5, 0);
    this.playerLight.target.position.set(0, 0.4, -1);
    this.scene.add(this.playerLight);
    this.scene.add(this.playerLight.target);

    this.weaponScene.add(new THREE.AmbientLight(0x666666, 0.6));
    const wDir = new THREE.DirectionalLight(0xffeedd, 1.6);
    wDir.position.set(1, 2, 2);
    this.weaponScene.add(wDir);
  }

  /**
   * Apply difficulty-based lighting settings.
   * @param {{ ambientIntensity: number, fogDensity: number, flashlightIntensity: number }} diff
   */
  applyDifficultyLighting(diff) {
    if (this._ambientLight) {
      this._ambientLight.intensity = diff.ambientIntensity * AMBIENT_GAIN;
    }
    if (this.scene.fog) {
      this.scene.fog.density = diff.fogDensity;
    }
    if (this.playerLight) {
      this.playerLight.intensity = diff.flashlightIntensity;
    }
  }

  /**
   * Smoothly zoom camera FOV for ADS / hip-fire.
   * @param {boolean} aiming - True = ADS, false = hip-fire
   */
  setADS(aiming, weapon = null) {
    const target = aiming ? (weapon?.render?.adsFOV ?? 42) : 75;
    if (Math.abs(this.camera.fov - target) > 0.2) {
      this.camera.fov += (target - this.camera.fov) * 0.18;
      this.camera.updateProjectionMatrix();
    }

    this._updateADSOverlay(aiming, target);
  }

  _updateADSOverlay(aiming, targetFov) {
    if (!this.aimFocusOverlay) {
      return;
    }

    const focusConfig = GameConfig.EFFECTS.ADS_FOCUS;
    const intensity = clamp(focusConfig.INTENSITY ?? 1, 0, 2);
    const normalizedZoom = clamp((75 - targetFov) / 53, 0, 1);
    const blur = lerp(
      focusConfig.BLUR_MIN,
      focusConfig.BLUR_MAX,
      normalizedZoom,
    );
    const clearRadius = lerp(
      focusConfig.CLEAR_RADIUS_MAX,
      focusConfig.CLEAR_RADIUS_MIN,
      normalizedZoom * intensity,
    );
    const feather = lerp(
      focusConfig.FEATHER_MIN,
      focusConfig.FEATHER_MAX,
      normalizedZoom,
    );
    const tintAlpha = lerp(
      focusConfig.TINT_MIN,
      focusConfig.TINT_MAX,
      normalizedZoom * intensity,
    );
    const profile = [
      blur.toFixed(1),
      clearRadius.toFixed(1),
      feather.toFixed(1),
      tintAlpha.toFixed(2),
    ].join(":");

    if (
      this._adsVisualState.aiming === aiming &&
      this._adsVisualState.profile === profile
    ) {
      return;
    }

    this._adsVisualState.aiming = aiming;
    this._adsVisualState.profile = profile;

    this.aimFocusOverlay.classList.toggle("active", aiming);
    this.aimFocusOverlay.style.setProperty(
      "--ads-focus-blur",
      `${blur.toFixed(1)}px`,
    );
    this.aimFocusOverlay.style.setProperty(
      "--ads-focus-clear-radius",
      `${clearRadius.toFixed(1)}%`,
    );
    this.aimFocusOverlay.style.setProperty(
      "--ads-focus-feather",
      `${feather.toFixed(1)}%`,
    );
    this.aimFocusOverlay.style.setProperty(
      "--ads-focus-tint",
      `rgba(6, 8, 14, ${tintAlpha.toFixed(2)})`,
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // Materials & Textures
  // ═══════════════════════════════════════════════════════════════

  _buildMaterials() {
    // Enemy materials are populated on-demand via EntityRegistry.getMaterials()
    // Do not pre-fill — _getEnemyMats() will call getMaterials() from the model descriptor
    this._enemyMats = {};

    this._botMat = createMarineMaterials();

    // Only the base Weapon placeholder uses this palette.
    this._wMat = { metal: gunMaterials().parkerized };
  }

  // ─────────────────────────────────────────────────────────────────
  // Blood System
  // ─────────────────────────────────────────────────────────────────

  /**
   * Spawn blood splatter at world position (called on enemy hit/death).
   * @param {number} wx - World X
   * @param {number} wy - World Y (map grid)
   * @param {number} intensity - 1 = hit, 3 = death
   */
  spawnBlood(wx, wy, intensity = 1) {
    this.bloodSystem.spawnBlood(wx, wy, intensity);
  }

  spawnShell(px, py, angle, shellConfig = {}) {
    this.shellSystem.spawnShell(px, py, angle, shellConfig);
  }

  spawnExplosion(wx, wy) {
    this.explosionSystem.spawnExplosion(wx, wy);
  }

  startDeathAnimation(mesh) {
    this.deathSystem.start(mesh);
  }

  // ═══════════════════════════════════════════════════════════════
  // Map Geometry
  // ═══════════════════════════════════════════════════════════════

  /**
   * Build instanced 3D geometry from a 2D tile map.
   * Call once after map generation / regeneration.
   * @param {number[][]} map
   */
  buildMap(map) {
    this.mapRenderer.build(map);
  }

  // ═══════════════════════════════════════════════════════════════
  // Enemy 3D Models
  // ═══════════════════════════════════════════════════════════════

  /**
   * Return material set for the given enemy type.
   * Falls back to the demon materials for unknown types.
   * New enemy types get their materials from their EntityRegistry config
   * (config.getMaterials()) so Renderer doesn't need to be updated.
   */
  _getEnemyMats(type) {
    if (!this._enemyMats[type]) {
      const config = EntityRegistry.getConfig(ENTITY_CATEGORIES.ENEMY, type);
      if (config?.getMaterials) {
        this._enemyMats[type] = config.getMaterials();
      } else {
        return this._enemyMats.demon;
      }
    }
    return this._enemyMats[type];
  }

  _createEnemyMesh(enemy) {
    const g = new THREE.Group();
    const mats = this._getEnemyMats(enemy.type);
    enemy.createMesh(g, mats);
    g.userData.hitFlashTimer = 0;
    return g;
  }

  _clonePreviewMaterials(group) {
    group.traverse((child) => {
      if (!child.isMesh || !child.material) {
        return;
      }

      if (Array.isArray(child.material)) {
        child.material = child.material.map((material) => material.clone());
        return;
      }

      child.material = child.material.clone();
    });

    return group;
  }

  // ═══════════════════════════════════════════════════════════════
  // Weapon 3D Models
  // ═══════════════════════════════════════════════════════════════

  _populateWeaponGroup(group, weapon) {
    group.clear();
    if (weapon && typeof weapon.buildModel === "function") {
      weapon.buildModel(group, this._wMat);
    } else {
      // Fallback: plain box
      const m = this._wMat;
      const geo = new THREE.BoxGeometry(0.08, 0.05, 0.3);
      group.add(new THREE.Mesh(geo, m.metal));
    }
  }

  _buildWeaponModel(weapon) {
    this._populateWeaponGroup(this.weaponGroup, weapon);

    const gunBuildCfg = weapon?.render || {};
    const [baseX, baseY, baseZ] = gunBuildCfg.basePosition ?? [
      0.14, -0.14, -0.33,
    ];
    const baseRotationY = gunBuildCfg.baseRotationY ?? -0.06;
    this.weaponGroup.position.set(baseX, baseY, baseZ);
    this.weaponGroup.rotation.y = baseRotationY;

    this._currentWeaponType = (weapon?.name ?? "").toLowerCase();
  }

  // ═══════════════════════════════════════════════════════════════
  // Enemy Mesh Management
  // ═══════════════════════════════════════════════════════════════

  /**
   * Shared mesh lifecycle loop for enemies and bots.
   * @param {Array} entities
   * @param {THREE.Group} group
   * @param {(entity: object) => void} spawnFn - called when mesh needs creating
   * @param {(entity: object) => void} updateFn - called every frame for live entities
   */
  _updateEntityMeshes(entities, group, spawnFn, updateFn) {
    for (const entity of entities) {
      if (entity.isDead) {
        if (entity.mesh) {
          this.deathSystem.start(entity.mesh);
          entity.removeMesh(group);
        }
        continue;
      }
      if (!entity.mesh) {
        spawnFn(entity);
      }
      updateFn(entity);
    }
  }

  /**
   * Hide entities that walls block from view, so their meshes are not drawn.
   * Sight is tested to the centre and both edges of each body, so one peeking
   * round a corner stays visible.
   * @param {Array<{x: number, y: number, mesh: THREE.Object3D}>} entities
   * @param {number[][]} [map]
   */
  _cullHidden(entities, map) {
    const { x, z } = this.camera.position;
    const inOpen = map?.[Math.floor(z)]?.[Math.floor(x)] === 0;
    for (const entity of entities) {
      if (!entity.mesh) {
        continue;
      }
      const dx = entity.x - x;
      const dy = entity.y - z;
      const length = Math.hypot(dx, dy);
      // Sideways offset of half a body width, across the line of sight.
      const sx = (-dy / length) * BODY_HALF_WIDTH;
      const sy = (dx / length) * BODY_HALF_WIDTH;
      entity.mesh.visible =
        !inOpen ||
        length < 2 ||
        [0, 1, -1].some((side) =>
          RayCaster.hasLineOfSight(
            x,
            z,
            entity.x + sx * side,
            entity.y + sy * side,
            map,
          ),
        );
    }
  }

  _updateEnemyMeshes(enemies, t) {
    this._updateEntityMeshes(
      enemies,
      this.enemiesGroup,
      (e) => e.spawnMesh(this.enemiesGroup, this._getEnemyMats(e.type)),
      (e) => e.updateMesh(this.camera.position.x, this.camera.position.z, t),
    );
  }

  createEnemyPreview(type) {
    const mats = this._getEnemyMats(type);
    const tmp = EnemyFactory.create(type, 0, 0);
    const root = new THREE.Group();
    tmp.spawnMesh(root, mats);
    return this._clonePreviewMaterials(tmp.mesh);
  }

  createWeaponPreview(weapon) {
    const previewGroup = new THREE.Group();
    this._populateWeaponGroup(previewGroup, weapon);
    return this._clonePreviewMaterials(previewGroup);
  }

  createBotPreview(weaponType = "pistol") {
    const bot = new FriendlyBot(0, 0);
    bot.weaponType = weaponType;
    const root = new THREE.Group();
    bot.createMesh(root, this._botMat);
    // Show only the requested weapon sub-mesh
    if (root.userData.weapons) {
      for (const [key, wMesh] of Object.entries(root.userData.weapons)) {
        wMesh.visible = key === weaponType;
      }
    }
    return this._clonePreviewMaterials(root);
  }

  // ═══════════════════════════════════════════════════════════════
  // Friendly Bot Mesh Management
  // ═══════════════════════════════════════════════════════════════

  /**
   * Remove all enemy and bot meshes from the scene and cancel pending death
   * animations. Call this before reinitialising the world on a new game.
   */
  clearEntities() {
    this.enemiesGroup.clear();
    this.botsGroup.clear();
    this.vehiclesGroup.clear();
    // Cancel any mid-animation death meshes that were moved to the root scene
    this.deathSystem.clear();
  }

  _updateBotMeshes(bots, t) {
    this._updateEntityMeshes(
      bots,
      this.botsGroup,
      (b) => b.spawnMesh(this.botsGroup, this._botMat),
      (b) => b.updateMesh(t),
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // Public Render API  (preserves original Game.js interface)
  // ═══════════════════════════════════════════════════════════════

  /**
   * Render the full 3D world.
   * @param {Player}   player
   * @param {Enemy[]}  enemies
   * @param {number[][]} map      — used for chase-camera wall clipping; geometry built via buildMap()
   * @param {Array}    _splatters  — placeholder
   * @param {FriendlyBot[]} bots
   * @param {Vehicle[]} vehicles
   */
  renderWorld(player, enemies, map, _splatters = [], bots = [], vehicles = []) {
    const t = performance.now() / 1000;

    // Sync camera to player
    // angle=0 → facing +X → rotation.y must be -PI/2
    // angle=PI/2 → facing +Z → rotation.y must be -PI
    // Formula: rotation.y = -PI/2 - player.angle
    const eye = player.vehicle
      ? chaseCameraPose(player, map)
      : { x: player.x, y: 1.0, z: player.y, pitch: player.pitch };
    const pitch = eye.pitch;
    this.camera.position.set(eye.x, eye.y, eye.z);
    this.camera.rotation.y = -Math.PI / 2 - player.angle;
    this.camera.rotation.x = pitch;

    // Move flashlight with the camera — follow both yaw and pitch.
    if (this.playerLight) {
      const pitchCos = Math.cos(pitch);
      const dx = Math.cos(player.angle) * pitchCos;
      const dy = Math.sin(pitch);
      const dz = Math.sin(player.angle) * pitchCos;
      this.playerLight.position.set(eye.x, eye.y, eye.z);
      this.playerLight.target.position.set(
        eye.x + dx * 8,
        eye.y + dy * 8,
        eye.z + dz * 8,
      );
      this.playerLight.target.updateMatrixWorld();
    }

    this._updateEnemyMeshes(enemies, t);
    this._updateBotMeshes(bots, t);
    this._cullHidden(enemies, map);
    this._cullHidden(bots, map);
    this._updateEntityMeshes(
      vehicles,
      this.vehiclesGroup,
      (v) => v.spawnMesh(this.vehiclesGroup),
      (v) => v.updateMesh(),
    );

    // Update particle systems
    const dt = Math.min(1 / 30, t - (this._lastT || t));
    this._lastT = t;
    this.bloodSystem.update(dt);
    this.shellSystem.update(dt);
    this.explosionSystem.update(dt);
    this.deathSystem.update(t);

    // Flicker torch lights
    this.mapRenderer.updateLights(
      t,
      this.camera.position.x,
      this.camera.position.z,
    );

    // Main world render
    this.renderer.render(this.scene, this.camera);

    // Weapon render on top (depth clear preserves z-ordering)
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.renderer.render(this.weaponScene, this.weaponCamera);
    this.renderer.autoClear = true;
  }

  /**
   * Update weapon model and animate bob / recoil / reload.
   * @param {Player} player
   */
  renderWeapon(player) {
    // Seated in a vehicle the view is third-person; no hand-held weapon.
    this.weaponGroup.visible = !player.vehicle;
    const weapon = player.currentWeapon;
    if (!weapon || player.vehicle) {
      return;
    }

    const ltype = (weapon.name ?? "").toLowerCase();
    if (ltype !== this._currentWeaponType) {
      this._buildWeaponModel(weapon);
    }

    const t = performance.now() / 1000;
    const aiming = !!player.isAiming;
    const bob =
      typeof player.headBob === "number" ? Math.sin(player.headBob) : 0;
    const recoil =
      typeof player.recoilOffset === "number" ? player.recoilOffset : 0;

    const gunRenderCfg = weapon.render || {};
    const [bx, by, bz] = gunRenderCfg.basePosition ?? [0.14, -0.14, -0.33];
    const [ax, ay, az] = aiming
      ? (gunRenderCfg.adsOffset ?? [0, 0, 0])
      : [0, 0, 0];
    const hipYRot = gunRenderCfg.baseRotationY ?? -0.06;
    const aimYRot = (gunRenderCfg.adsRotation ?? hipYRot) * 0.2;
    const yRot = aiming ? aimYRot : hipYRot;

    // ── Reload animation ─────────────────────────────────────────
    // reloadTime is in ms; reloadStartTime is Date.now() epoch ms
    let reloadOffsetY = 0;
    let reloadTiltZ = 0;
    let reloadTiltX = 0;
    let reloadOffsetZ = 0;

    if (weapon.isReloading && weapon.reloadTime > 0) {
      const elapsed = Date.now() - weapon.reloadStartTime; // ms
      const progress = Math.min(elapsed / weapon.reloadTime, 1.0); // 0 → 1

      // Phase 0–35 %: weapon drops + tilts (eject / mag out)
      // Phase 35–65 %: held low and tilted (magazine swap)
      // Phase 65–100 %: rises back + un-tilts and snaps (chamber)
      const easeIn = (x) => x * x;
      const easeOut = (x) => 1 - (1 - x) * (1 - x);

      if (progress < 0.35) {
        const p = easeIn(progress / 0.35);
        reloadOffsetY = -0.22 * p;
        reloadTiltZ = 0.55 * p; // tilt weapon outward
        reloadOffsetZ = 0.06 * p; // pull slightly toward player
        reloadTiltX = 0.3 * p; // angle barrel down
      } else if (progress < 0.65) {
        reloadOffsetY = -0.22;
        reloadTiltZ = 0.55;
        reloadOffsetZ = 0.06;
        reloadTiltX = 0.3;
      } else {
        const p = easeOut((progress - 0.65) / 0.35);
        reloadOffsetY = -0.22 * (1 - p);
        reloadTiltZ = 0.55 * (1 - p);
        reloadOffsetZ = 0.06 * (1 - p);
        reloadTiltX = 0.3 * (1 - p);
        // Overshoot snap at the very end
        if (p > 0.85) {
          const snap = Math.sin(((p - 0.85) / 0.15) * Math.PI) * 0.04;
          reloadOffsetY += snap;
        }
      }
    }

    // ── Apply all transforms ─────────────────────────────────────
    const bobStrength = aiming ? 0.25 : 1.0;
    this.weaponGroup.position.set(
      bx + ax + Math.cos(t * 3) * bob * 0.006 * bobStrength,
      by + ay + Math.sin(t * 6) * bob * 0.01 * bobStrength + reloadOffsetY,
      bz + az + recoil * 0.05 + reloadOffsetZ,
    );
    this.weaponGroup.rotation.x = recoil * 0.12 + reloadTiltX;
    this.weaponGroup.rotation.y = yRot;
    this.weaponGroup.rotation.z =
      Math.sin(t * 3) * bob * 0.015 * bobStrength + reloadTiltZ;
  }

  /**
   * Briefly flash the muzzle light on weapon fire.
   * @param {Object} [weapon] - Weapon instance with render/audio metadata
   */
  triggerMuzzleFlash(weapon) {
    const muzzleConfig = weapon?.render?.muzzleFlash || {};
    const intensity = muzzleConfig.intensity ?? 5.0;
    const color = muzzleConfig.color ?? 0xff9922;
    const duration = muzzleConfig.duration ?? 0.09;

    this.muzzleFlashLight.color.setHex(color);
    this.muzzleFlashLight.intensity = intensity;
    setTimeout(() => {
      this.muzzleFlashLight.intensity = 0;
    }, duration * 1000);
  }

  _onResize() {
    const w = window.innerWidth,
      h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.weaponCamera.aspect = w / h;
    this.weaponCamera.updateProjectionMatrix();
  }
}
