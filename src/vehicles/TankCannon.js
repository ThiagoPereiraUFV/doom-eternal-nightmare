/**
 * TankCannon - vehicle-mounted main gun.
 * Direct fire: the round flies flat along the turret until it meets the first
 * enemy or wall, then detonates with splash damage.
 *
 * Deliberately not registered in EntityRegistry: it only exists on a vehicle,
 * so it must never appear in the player's loadout or the weapon viewer.
 */

import { Weapon } from "../weapons/Weapon.js";

// Detonate slightly in front of a wall so the blast isn't buried inside it.
const WALL_STANDOFF = 0.3;

export class TankCannon extends Weapon {
  constructor(name, stats) {
    super(name, stats);
    this.splashRadius = stats.splashRadius;
  }

  // The round travels flat from the barrel regardless of camera pitch.
  _getShotPitch() {
    return 0;
  }

  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;
    this.consumeAmmo();

    const angle = player.angle + (Math.random() - 0.5) * this.spread;
    const impact = this._raycast(player.x, player.y, angle, map, enemies, 0);
    const distance =
      impact.type === "enemy"
        ? impact.distance
        : Math.max(0, impact.distance - WALL_STANDOFF);
    const blast = {
      x: player.x + Math.cos(angle) * distance,
      y: player.y + Math.sin(angle) * distance,
    };

    const hits = [];
    for (const enemy of enemies) {
      if (enemy.isDead) {
        continue;
      }
      const dist = Math.hypot(enemy.x - blast.x, enemy.y - blast.y);
      if (dist <= this.splashRadius) {
        hits.push({
          type: "enemy",
          enemy,
          distance,
          damage: Math.round(this.damage * (1 - dist / this.splashRadius)),
          x: blast.x,
          y: blast.y,
        });
      }
    }

    eventManager?.emit("weaponFired", { weapon: this, angle, pitch: 0, hits });
    eventManager?.emit("explosion", {
      x: blast.x,
      y: blast.y,
      radius: this.splashRadius,
    });

    return {
      success: true,
      hits,
      recoil: this.recoil,
      screenShake: this.screenShake,
    };
  }
}

export default TankCannon;
