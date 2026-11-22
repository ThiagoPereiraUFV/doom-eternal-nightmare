import { describe, it, expect } from "vitest";
import {
  chaseCameraPose,
  crosshairTarget,
} from "../../src/vehicles/chaseCamera.js";
import { GameConfig } from "../../src/config/GameConfig.js";

function openMap(size = 40) {
  const map = [];
  for (let y = 0; y < size; y++) {
    map[y] = [];
    for (let x = 0; x < size; x++) {
      map[y][x] =
        x === 0 || y === 0 || x === size - 1 || y === size - 1 ? 1 : 0;
    }
  }
  return map;
}

const { CAMERA_DISTANCE, CAMERA_HEIGHT, CAMERA_PITCH, CAMERA_WALL_MARGIN } =
  GameConfig.VEHICLE;

describe("chaseCameraPose", () => {
  it("sits behind the aim direction at chase height in open space", () => {
    const pose = chaseCameraPose(
      { x: 20, y: 20, angle: 0, pitch: 0.1 },
      openMap(),
    );
    expect(pose.x).toBeCloseTo(20 - CAMERA_DISTANCE, 5);
    expect(pose.z).toBeCloseTo(20);
    expect(pose.y).toBe(CAMERA_HEIGHT);
    expect(pose.pitch).toBeCloseTo(0.1 + CAMERA_PITCH);
  });

  it("pulls in instead of entering a wall behind it", () => {
    // Wall tiles at x = 0; leave less room than the full chase distance.
    const pose = chaseCameraPose(
      { x: 3, y: 20, angle: 0, pitch: 0 },
      openMap(),
    );
    expect(pose.x).toBeGreaterThanOrEqual(1 + CAMERA_WALL_MARGIN - 0.11);
    expect(pose.x).toBeLessThan(3);
  });
});

describe("crosshairTarget", () => {
  it("lands on the floor when looking down", () => {
    const target = crosshairTarget(
      { x: 20, y: 20, angle: 0, pitch: -0.4 },
      openMap(),
    );
    expect(target.height).toBeLessThan(0.2);
    expect(target.x).toBeGreaterThan(20 - CAMERA_DISTANCE);
  });

  it("stops at the ceiling when looking up", () => {
    const target = crosshairTarget(
      { x: 20, y: 20, angle: 0, pitch: 0.8 },
      openMap(),
    );
    expect(target.height).toBeGreaterThan(GameConfig.MAP.CEILING_HEIGHT - 0.2);
  });

  it("stops at a wall ahead", () => {
    const target = crosshairTarget(
      { x: 30, y: 20, angle: 0, pitch: -CAMERA_PITCH },
      openMap(),
    );
    expect(target.x).toBeGreaterThan(38);
    expect(target.x).toBeLessThan(39);
  });
});
