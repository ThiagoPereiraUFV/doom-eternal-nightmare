/**
 * Demon — enemy entity + mesh in one class.
 * Extends Enemy for game logic; MeshBuilderMixin adds geometry helpers.
 * Call createMesh(group, mat) to populate a THREE.Group with the demon model.
 */
import { Enemy } from "./Enemy.js";
import { MeshBuilderMixin } from "../../utils/MeshBuilder.js";
import { assemble } from "./meshes/rig.js";
import { defineDemon } from "./meshes/demon.js";

export class Demon extends MeshBuilderMixin(Enemy) {
  static config = {
    type: "demon",
    health: 50,
    speed: 0.025,
    color: { r: 180, g: 40 },
    targetHeight: 1.45,
    targetCenterHeight: 0.72,
  };

  constructor(x, y, config) {
    super("demon", x, y, config ?? Demon.config);
  }

  /**
   * Build the demon mesh into the provided group.
   * @param {THREE.Group} group
   * @param {object} mat - palette from the model descriptor's getMaterials()
   */
  createMesh(group, mat) {
    const j = assemble(group, "demon", mat, defineDemon);
    group.userData.animate = (t) => {
      const s = Math.sin(t * 4.5);
      j.thighL.rotation.x = s * 0.45;
      j.thighR.rotation.x = -s * 0.45;
      j.shinL.rotation.x = Math.max(0, -s) * 0.4;
      j.shinR.rotation.x = Math.max(0, s) * 0.4;
      j.armL.rotation.x = -0.15 - s * 0.35;
      j.armR.rotation.x = -0.15 + s * 0.35;
      j.foreL.rotation.x = -0.3 + Math.sin(t * 4.5 + 0.6) * 0.2;
      j.foreR.rotation.x = -0.3 - Math.sin(t * 4.5 + 0.6) * 0.2;
      j.body.position.y = 0.72 + Math.abs(s) * 0.02;
      j.head.rotation.y = Math.sin(t * 1.3) * 0.18;
      j.tail.rotation.y = Math.sin(t * 2.2) * 0.3;
    };
  }
}
