/**
 * Brute — enemy model descriptor.
 * Self-registers with EntityRegistry on import.
 */

import * as THREE from "three";
import { pbr } from "../../../models/textures.js";
import { Brute } from "../Brute.js";
import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../../../registry/EntityRegistry.js";

const config = {
  ...Brute.config,
  getMaterials() {
    const glow = (color, emissiveIntensity) =>
      new THREE.MeshStandardMaterial({
        color: 0x000000,
        emissive: new THREE.Color(color),
        emissiveIntensity,
        roughness: 0.2,
      });
    const hide = (roughness) =>
      pbr("hide", 0xffffff, { vertexColors: true, roughness, bump: 0.55 });
    return {
      body: hide(0.85),
      head: hide(0.8),
      eye: glow(0xff2a08, 3),
      horn: pbr("bone", 0xffffff, { vertexColors: true, roughness: 0.65 }),
      bone: pbr("bone", 0xffffff, { vertexColors: true, roughness: 0.45 }),
    };
  },
};

EntityRegistry.register(ENTITY_CATEGORIES.ENEMY, config, Brute);

export default Brute;
export { config };
