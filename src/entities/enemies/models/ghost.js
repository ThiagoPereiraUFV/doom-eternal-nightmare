/**
 * Ghost — enemy model descriptor.
 * Self-registers with EntityRegistry on import.
 */

import * as THREE from "three";
import { pbr } from "../../../models/textures.js";
import { Ghost } from "../Ghost.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../../registry/EntityRegistry.js";

const config = {
  ...Ghost.config,
  getMaterials() {
    const glow = (color, emissiveIntensity) =>
      new THREE.MeshStandardMaterial({
        color: 0x000000,
        emissive: new THREE.Color(color),
        emissiveIntensity,
        roughness: 0.2,
      });
    const ecto = (recipe, opacity, emissive, emissiveIntensity) =>
      pbr(recipe, 0xffffff, {
        vertexColors: true,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(emissive),
        emissiveIntensity,
      });
    return {
      body: ecto("fabric", 0.74, 0x12406a, 0.55),
      head: ecto("skin", 0.92, 0x1d5a70, 0.45),
      eye: glow(0x39f2ff, 3.5),
      horn: ecto("fabric", 0.4, 0x1a5080, 0.8),
      bone: ecto("bone", 0.9, 0x3a7080, 0.5),
    };
  },
};

EntityRegistry.register(ENTITY_CATEGORIES.ENEMY, config, Ghost);

export default Ghost;
export { config };
