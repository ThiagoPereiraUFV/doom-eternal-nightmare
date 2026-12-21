/** Shared firearm finishes, created on first use. */

import * as THREE from "three";
import { pbr } from "./textures.js";

let materials = null;

export function gunMaterials() {
  materials ??= {
    blued: pbr("metal", 0x3c3f45, {
      metalness: 0.9,
      roughness: 0.48,
      bump: 0.25,
    }),
    parkerized: pbr("metal", 0x46474a, {
      metalness: 0.7,
      roughness: 0.72,
      bump: 0.5,
    }),
    anodized: pbr("metal", 0x2e3033, {
      metalness: 0.65,
      roughness: 0.62,
      bump: 0.3,
    }),
    steel: pbr("metal", 0x9aa0a8, {
      metalness: 0.95,
      roughness: 0.38,
      bump: 0.3,
    }),
    brass: pbr("metal", 0xc69a4a, { metalness: 0.95, roughness: 0.4 }),
    polymer: pbr("stipple", 0x25262a, { roughness: 0.68, bump: 0.45 }),
    grip: pbr("stipple", 0x1b1c1f, { roughness: 0.85, bump: 1.4 }),
    rubber: pbr("stipple", 0x151515, { roughness: 1, bump: 0.6 }),
    fde: pbr("stipple", 0x93774f, { roughness: 0.7, bump: 0.5 }),
    olive: pbr("paint", 0x58603f, { roughness: 0.75, metalness: 0.2 }),
    walnut: pbr("wood", 0x74452a, { roughness: 0.62, bump: 0.35 }),
    bore: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }),
    lens: new THREE.MeshStandardMaterial({
      color: 0x2b4c6e,
      roughness: 0.04,
      metalness: 0.6,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    dot: new THREE.MeshBasicMaterial({ color: 0xff2a1a }),
    tritium: new THREE.MeshBasicMaterial({ color: 0x9cff8a }),
    whiteDot: new THREE.MeshStandardMaterial({ color: 0xd8d8d0 }),
  };
  return materials;
}
