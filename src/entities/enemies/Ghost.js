/**
 * Ghost — enemy entity + mesh in one class.
 * Extends Enemy for game logic; MeshBuilderMixin adds geometry helpers.
 * Call createMesh(group, mat) to populate a THREE.Group with the ghost model.
 */
import { Enemy } from "./Enemy.js";
import { MeshBuilderMixin } from "../../utils/MeshBuilder.js";
import { assemble } from "./meshes/rig.js";
import { defineGhost } from "./meshes/ghost.js";

export class Ghost extends MeshBuilderMixin(Enemy) {
  static config = {
    type: "ghost",
    health: 30,
    speed: 0.03,
    color: { r: 200, g: 200 },
    targetHeight: 0.95,
    targetCenterHeight: 0.52,
  };

  constructor(x, y, config) {
    super("ghost", x, y, config ?? Ghost.config);
  }

  /**
   * Build the ghost mesh into the provided group.
   * @param {THREE.Group} group
   * @param {object} mat - palette from the model descriptor's getMaterials()
   */
  createMesh(group, mat) {
    const j = assemble(group, "ghost", mat, defineGhost);
    group.userData.animate = (t) => {
      j.body.position.y = 0.6 + Math.sin(t * 1.8) * 0.07;
      j.body.rotation.z = Math.sin(t * 1.1) * 0.05;
      j.tail.rotation.x = Math.sin(t * 2.3) * 0.12;
      j.tail.rotation.z = Math.sin(t * 1.7) * 0.1;
      j.head.rotation.y = Math.sin(t * 0.8) * 0.25;
      j.armL.rotation.x = Math.sin(t * 2.2) * 0.18;
      j.armR.rotation.x = Math.sin(t * 2.2 + 1.1) * 0.18;
      j.armL.rotation.z = Math.sin(t * 1.6) * 0.12;
      j.armR.rotation.z = -Math.sin(t * 1.6 + 0.8) * 0.12;
    };
  }
}
