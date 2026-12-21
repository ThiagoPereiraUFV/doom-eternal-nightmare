/**
 * FriendlyBot Entity
 * Allied AI companion that assists the player.
 * All entity features — AI state, mesh geometry, and combat — grouped in one class.
 */

import { GameConfig } from "../../config/GameConfig.js";
import { MeshBuilderMixin } from "../../utils/MeshBuilder.js";
import { buildMarine } from "./marineMesh.js";
import { Entity } from "../Entity.js";

export class FriendlyBot extends MeshBuilderMixin(Entity) {
  static _nextId = 0;

  constructor(x, y) {
    super(x, y);
    this.id = `bot_${++FriendlyBot._nextId}`;

    this.health = GameConfig.BOT.HEALTH;
    this.maxHealth = GameConfig.BOT.HEALTH;
    this.speed = GameConfig.BOT.SPEED;

    this.isDead = false;
    this.deathTime = 0;

    // Current high-level command
    this.command = GameConfig.BOT.COMMANDS.FOLLOW;

    // Active behavior state object
    this.stateObject = null;
    this.currentState = null;

    // Movement helpers shared by states
    this.stuckCounter = 0;
    this.searchWanderTarget = null;
    this.searchWanderTime = 0;

    // Combat state
    this.lastAttackTime = 0;
    this.currentTarget = null;

    // Current weapon type chosen by attack range: 'shotgun' | 'pistol' | 'sniper'
    this.weaponType = "pistol";

    // Injected by Game._updateBots — give states access without changing execute signature
    this.eventManager = null;
    this.audioSystem = null;

    // Vehicle the bot is riding (null on foot). seatIndex null = inside the
    // hull, out of sight; otherwise standing in that turret hatch.
    this.vehicle = null;
    this.seatIndex = null;
    this.elevation = 0;

    // 3D mesh — owned by this entity; set by spawnMesh()
    this.mesh = null;
  }

  /**
   * Assign a new command and its associated behavior state.
   * @param {string} command - One of GameConfig.BOT.COMMANDS
   * @param {BotBehavior} stateObject - Behavior implementing execute()
   */
  setCommand(command, stateObject) {
    if (this.stateObject && typeof this.stateObject.exit === "function") {
      this.stateObject.exit(this);
    }
    this.command = command;
    this.stateObject = stateObject;
    this.currentState = command;
    if (stateObject && typeof stateObject.enter === "function") {
      stateObject.enter(this);
    }
  }

  /**
   * Tick the bot's AI behavior.
   * @param {Player} player
   * @param {Enemy[]} enemies
   * @param {number[][]} map
   * @param {number} deltaTime
   */
  update(player, enemies, map, deltaTime) {
    if (this.isDead) {
      return;
    }
    if (this.stateObject && typeof this.stateObject.execute === "function") {
      this.stateObject.execute(this, player, enemies, map, deltaTime);
    }
  }

  /**
   * Apply damage to this bot.
   * @param {number} amount
   */
  takeDamage(amount) {
    if (this.isDead) {
      return;
    }
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      this.deathTime = Date.now();
    }
  }

  /**
   * Build the bot mesh into the provided group.
   * Stores weapon sub-group refs in group.userData.weapons for runtime switching.
   * @param {THREE.Group} group
   * @param {{ armor, suit, visor, detail }} mat
   */
  createMesh(group, mat) {
    buildMarine(group, mat);
  }

  // ─── 3D Mesh Lifecycle ────────────────────────────────────────────────────

  /**
   * Sync position, rotation, animation and weapon visibility each frame.
   * @param {number} t - time in seconds
   */
  updateMesh(t) {
    if (!this.mesh) {
      return;
    }
    this.mesh.visible = !(this.vehicle && this.seatIndex === null);
    this.mesh.position.set(this.x, this.elevation, this.y);
    this.mesh.rotation.y = -Math.PI / 2 - this.angle;
    if (this.mesh.userData.animate) {
      this.mesh.userData.animate(t);
    }
    if (this.mesh.userData.weapons) {
      const wt = this.weaponType ?? "pistol";
      for (const [key, wMesh] of Object.entries(this.mesh.userData.weapons)) {
        wMesh.visible = key === wt;
      }
    }
  }
}

export default FriendlyBot;
