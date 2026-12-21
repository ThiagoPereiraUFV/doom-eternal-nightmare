/**
 * Image-based lighting and filmic tone mapping. Metals need an environment to
 * reflect; without one they render as flat black.
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const environments = new WeakMap();

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {number} [intensity] - strength of the environment light
 */
export function applyStudioLook(renderer, scene, intensity = 0.7) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  let environment = environments.get(renderer);
  if (!environment) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    environments.set(renderer, environment);
  }
  scene.environment = environment;
  scene.environmentIntensity = intensity;
}
