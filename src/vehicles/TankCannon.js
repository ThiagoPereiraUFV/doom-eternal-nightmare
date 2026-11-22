/**
 * TankCannon - vehicle-mounted main gun.
 * Direct fire: the round flies straight along the barrel (turret heading and
 * gun elevation) until it meets an enemy, wall, the floor or the ceiling,
 * then detonates with splash damage.
 *
 * Deliberately not registered in EntityRegistry: it only exists on a vehicle,
 * so it must never appear in the player's loadout or the weapon viewer.
 */

import { Weapon } from "../weapons/Weapon.js";
import { GameConfig } from "../config/GameConfig.js";

// Detonate slightly in front of a wall so the blast isn't buried inside it.
const WALL_STANDOFF = 0.3;

export class TankCannon extends Weapon {
  constructor(name, stats) {
    super(name, stats);
    this.splashRadius = stats.splashRadius;
  }

  // The barrel's elevation, not the camera's pitch, sets the trajectory.
  _getShotPitch(player) {
    return player.vehicle?.gunElevation ?? 0;
  }

  /**
   * Horizontal distance at which a round fired at `pitch` reaches the floor
   * (aimed down) or the ceiling (aimed up).
   */
  _floorOrCeilingDistance(pitch) {
    if (pitch < 0) {
      return this.shotOriginHeight / Math.tan(-pitch);
    }
    if (pitch > 0) {
      const headroom = GameConfig.MAP.CEILING_HEIGHT - this.shotOriginHeight;
      return headroom / Math.tan(pitch);
    }
    return Infinity;
  }

  fire(context) {
    if (!this.canFire()) {
      return { success: false, reason: "cannot_fire" };
    }

    const { player, enemies, map, eventManager } = context;
    this.consumeAmmo();

    const angle = player.angle + (Math.random() - 0.5) * this.spread;
    const pitch = this._getShotPitch(player);
    const impact = this._raycast(
      player.x,
      player.y,
      angle,
      map,
      enemies,
      pitch,
    );
    const surfaceDistance = this._floorOrCeilingDistance(pitch);
    let distance;
    if (surfaceDistance < impact.distance) {
      distance = surfaceDistance;
    } else if (impact.type === "enemy") {
      distance = impact.distance;
    } else {
      distance = Math.max(0, impact.distance - WALL_STANDOFF);
    }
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

    eventManager?.emit("weaponFired", { weapon: this, angle, pitch, hits });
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
