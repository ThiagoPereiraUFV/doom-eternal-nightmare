/**
 * BotMountedState
 * Bot rides the player's vehicle. Hatch riders stay locked to their seat as
 * the turret turns and keep engaging enemies in range; riders without a hatch
 * stay inside the hull and do nothing until the crew dismounts.
 */
import { BotBehavior } from "./BotBehavior.js";
import { GameConfig } from "../config/GameConfig.js";

export class BotMountedState extends BotBehavior {
  constructor() {
    super("mounted");
  }

  execute(bot, _player, enemies, map, _deltaTime) {
    const vehicle = bot.vehicle;
    if (bot.seatIndex === null) {
      bot.x = vehicle.x;
      bot.y = vehicle.y;
      return;
    }

    const seat = vehicle.seatPosition(bot.seatIndex);
    bot.x = seat.x;
    bot.y = seat.y;
    bot.elevation = seat.elevation;

    const target = this._findTarget(
      bot,
      enemies,
      map,
      GameConfig.BOT.ATTACK_RANGE,
    );
    if (target) {
      bot.angle = bot.angleTo(target.x, target.y);
      this._tryAttack(bot, target);
    } else {
      bot.angle = vehicle.turretAngle;
    }
  }
}
