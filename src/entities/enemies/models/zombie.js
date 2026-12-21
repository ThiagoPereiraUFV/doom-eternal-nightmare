/**
 * Zombie — enemy model descriptor.
 * Self-registers with EntityRegistry on import.
 */

import * as THREE from "three";
import { pbr } from "../../../models/textures.js";
import { Zombie } from "../Zombie.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../../registry/EntityRegistry.js";

const config = {
  ...Zombie.config,
  getMaterials() {
    const glow = (color, emissiveIntensity) =>
      new THREE.MeshStandardMaterial({
        color: 0x000000,
        emissive: new THREE.Color(color),
        emissiveIntensity,
        roughness: 0.2,
      });
    const skin = (roughness) =>
      pbr("skin", 0xffffff, { vertexColors: true, roughness, bump: 0.6 });
    return {
      body: skin(0.72),
      head: skin(0.68),
      cloth: pbr("fabric", 0xffffff, {
        vertexColors: true,
        side: THREE.DoubleSide,
        bump: 1.2,
      }),
      eye: glow(0xc8d890, 1.1),
      horn: pbr("bone", 0xffffff, { vertexColors: true, roughness: 0.6 }),
      bone: pbr("bone", 0xffffff, { vertexColors: true, roughness: 0.5 }),
    };
  },
};

EntityRegistry.register(ENTITY_CATEGORIES.ENEMY, config, Zombie);

export default Zombie;
export { config };
