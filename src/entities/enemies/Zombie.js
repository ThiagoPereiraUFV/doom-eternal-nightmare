/**
 * Zombie — enemy entity + mesh in one class.
 * Extends Enemy for game logic; MeshBuilderMixin adds geometry helpers.
 * Call createMesh(group, mat) to populate a THREE.Group with the zombie model.
 */
import { Enemy } from "./Enemy.js";
import { MeshBuilderMixin } from "../../utils/MeshBuilder.js";
import { assemble } from "./meshes/rig.js";
import { defineZombie } from "./meshes/zombie.js";

export class Zombie extends MeshBuilderMixin(Enemy) {
  static config = {
    type: "zombie",
    health: 80,
    speed: 0.015,
    color: { r: 120, g: 150 },
    targetHeight: 1.1,
    targetCenterHeight: 0.55,
  };

  constructor(x, y, config) {
    super("zombie", x, y, config ?? Zombie.config);
  }

  /**
   * Build the zombie mesh into the provided group.
   * @param {THREE.Group} group
   * @param {object} mat - palette from the model descriptor's getMaterials()
   */
  createMesh(group, mat) {
    const j = assemble(group, "zombie", mat, defineZombie);
    group.userData.animate = (t) => {
      const s = Math.sin(t * 2.8);
      j.thighL.rotation.x = s * 0.34;
      j.thighR.rotation.x = -s * 0.24;
      j.shinL.rotation.x = Math.max(0, -s) * 0.35;
      j.shinR.rotation.x = Math.max(0, s) * 0.2;
      // One arm reaches, the other drags.
      j.armL.rotation.x = -1.15 + s * 0.16;
      j.foreL.rotation.x = -0.35 + Math.sin(t * 2.8 + 0.4) * 0.18;
      j.armR.rotation.x = -0.25 + s * 0.1;
      j.foreR.rotation.x = -0.15 + Math.sin(t * 2.8 + 2) * 0.1;
      j.body.rotation.x = 0.14 + Math.abs(s) * 0.03;
      j.body.rotation.z = s * 0.05;
      j.head.rotation.z = 0.2 + Math.sin(t * 1.1) * 0.08;
    };
  }
}
