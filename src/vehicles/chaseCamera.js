/**
 * Third-person camera used while driving, and the world point under its
 * crosshair. Shared by the renderer (to place the camera) and the game (to
 * aim the gun), so the barrel always converges on what the player sees.
 */

import { GameConfig } from "../config/GameConfig.js";
import { isWalkable } from "../utils/MathUtils.js";

const STEP = 0.1;
// Crosshair rays that never meet a wall, floor or ceiling converge here.
const MAX_AIM_DISTANCE = 40;

/**
 * Camera behind the aim direction, pulled in before it would end up inside
 * a wall tile.
 * @returns {{ x: number, y: number, z: number, pitch: number }} three.js
 *   coordinates (z is the map's y)
 */
export function chaseCameraPose(player, map) {
  const { CAMERA_DISTANCE, CAMERA_HEIGHT, CAMERA_PITCH, CAMERA_WALL_MARGIN } =
    GameConfig.VEHICLE;
  const backX = -Math.cos(player.angle);
  const backY = -Math.sin(player.angle);

  let distance = 0;
  while (distance < CAMERA_DISTANCE) {
    const next = distance + STEP;
    const tx = Math.floor(player.x + backX * (next + CAMERA_WALL_MARGIN));
    const ty = Math.floor(player.y + backY * (next + CAMERA_WALL_MARGIN));
    if (!isWalkable(map, tx, ty)) {
      break;
    }
    distance = next;
  }

  return {
    x: player.x + backX * distance,
    y: CAMERA_HEIGHT,
    z: player.y + backY * distance,
    pitch: player.pitch + CAMERA_PITCH,
  };
}

/**
 * First wall, floor or ceiling point along the chase camera's centre ray.
 * @returns {{ x: number, y: number, height: number }} map coordinates
 */
export function crosshairTarget(player, map) {
  const camera = chaseCameraPose(player, map);
  const horizontal = Math.cos(camera.pitch);
  const dx = Math.cos(player.angle) * horizontal;
  const dy = Math.sin(player.angle) * horizontal;
  const dz = Math.sin(camera.pitch);
  const ceiling = GameConfig.MAP.CEILING_HEIGHT;

  let x = camera.x;
  let y = camera.z;
  let height = camera.y;
  for (let t = 0; t < MAX_AIM_DISTANCE; t += STEP) {
    const nx = x + dx * STEP;
    const ny = y + dy * STEP;
    const nh = height + dz * STEP;
    if (
      nh <= 0 ||
      nh >= ceiling ||
      !isWalkable(map, Math.floor(nx), Math.floor(ny))
    ) {
      break;
    }
    x = nx;
    y = ny;
    height = nh;
  }
  return { x, y, height };
}
