/**
 * Shared GLB loader for models produced by scripts/optimize-models.js.
 * Those files require EXT_meshopt_compression, so every loader must have the
 * meshopt decoder attached — keep this in sync with the build script.
 */

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/**
 * @param {string} url
 * @returns {Promise<import('three/addons/loaders/GLTFLoader.js').GLTF>}
 */
export function loadGLTF(url) {
  return loader.loadAsync(url);
}
