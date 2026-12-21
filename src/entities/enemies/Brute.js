/**
 * Brute — enemy entity + mesh in one class.
 * Extends Enemy for game logic; MeshBuilderMixin adds geometry helpers.
 * Call createMesh(group, mat) to populate a THREE.Group with the brute model.
 */
import { Enemy } from "./Enemy.js";
import { MeshBuilderMixin } from "../../utils/MeshBuilder.js";
import { assemble } from "./meshes/rig.js";
import { defineBrute } from "./meshes/brute.js";

export class Brute extends MeshBuilderMixin(Enemy) {
  static config = {
    type: "brute",
    health: 120,
    speed: 0.01,
    color: { r: 140, g: 60 },
    targetHeight: 2.2,
    targetCenterHeight: 1.1,
  };

  constructor(x, y, config) {
    super("brute", x, y, config ?? Brute.config);
  }

  /**
   * Build the brute mesh into the provided group.
   * @param {THREE.Group} group
   * @param {object} mat - palette from the model descriptor's getMaterials()
   */
  createMesh(group, mat) {
    const j = assemble(group, "brute", mat, defineBrute);
    group.userData.animate = (t) => {
      const s = Math.sin(t * 2.8);
      j.thighL.rotation.x = s * 0.34;
      j.thighR.rotation.x = -s * 0.34;
      j.shinL.rotation.x = Math.max(0, -s) * 0.35;
      j.shinR.rotation.x = Math.max(0, s) * 0.35;
      j.armL.rotation.x = -s * 0.24;
      j.armR.rotation.x = s * 0.24;
      j.foreL.rotation.x = -0.12 - s * 0.14;
      j.foreR.rotation.x = -0.12 + s * 0.14;
      j.body.rotation.z = s * 0.03;
      j.head.rotation.y = Math.sin(t * 0.9) * 0.12;
    };
  }
}
