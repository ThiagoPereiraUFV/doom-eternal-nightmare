/**
 * Demon — enemy model descriptor.
 *
 * Registers the Demon entity with EntityRegistry so that EnemyFactory
 * and Renderer can discover it automatically.
 * To add a new enemy, follow this pattern and import it in models/index.js.
 */

import * as THREE from "three";
import { pbr } from "../../../models/textures.js";
import { Demon } from "../Demon.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../../registry/EntityRegistry.js";

const config = {
  ...Demon.config,
  getMaterials() {
    const glow = (color, emissiveIntensity) =>
      new THREE.MeshStandardMaterial({
        color: 0x000000,
        emissive: new THREE.Color(color),
        emissiveIntensity,
        roughness: 0.2,
      });
    const skin = (roughness) =>
      pbr("skin", 0xffffff, { vertexColors: true, roughness, bump: 0.7 });
    return {
      body: skin(0.75),
      head: skin(0.66),
      eye: glow(0xff7a18, 3),
      horn: pbr("bone", 0xffffff, { vertexColors: true, roughness: 0.55 }),
      bone: pbr("bone", 0xffffff, { vertexColors: true, roughness: 0.4 }),
    };
  },
};

EntityRegistry.register(ENTITY_CATEGORIES.ENEMY, config, Demon);

export default Demon;
export { config };
