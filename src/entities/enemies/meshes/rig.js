/**
 * Jointed creature assembly. A rig lists parts, each with a pivot in model
 * space; geometry is authored in model space and re-centred on its pivot so
 * rotating a joint moves the limb like one. Geometry is built once per
 * creature type and shared by every instance.
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boxUVs } from "../../../models/Kit.js";
import { atDetail } from "../../../models/sculpt.js";

const cache = new Map();

/** Beyond this distance the coarser sculpt (about a quarter) is drawn. */
const LOD_DISTANCE = 4;
const LOD_COARSENESS = 2.3;

/** Merge geometries after giving them a flat colour and box UVs. */
export function solid(list, color = 0xffffff, tile = 0.12) {
  const c = new THREE.Color(color);
  return mergeGeometries(
    list.map((source) => {
      const g = source.index ? source.toNonIndexed() : source;
      g.deleteAttribute("uv");
      const n = g.attributes.position.count;
      const colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        c.toArray(colors, i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      return boxUVs(g, tile);
    }),
  );
}

/**
 * @param {THREE.Group} root
 * @param {string} type - cache key
 * @param {object} materials - palette indexed by the material names used
 * @param {() => object} define - returns { name: { parent?, pivot,
 *   meshes: [[materialName, geometry]] } }
 * @returns {Record<string, THREE.Group>} joints by part name
 */
export function assemble(root, type, materials, define) {
  let parts = cache.get(type);
  if (!parts) {
    const recentre = (built) => {
      for (const part of Object.values(built)) {
        for (const [, geometry] of part.meshes) {
          geometry.translate(-part.pivot[0], -part.pivot[1], -part.pivot[2]);
        }
      }
      return built;
    };
    parts = recentre(define());
    const far = recentre(atDetail(LOD_COARSENESS, define));
    for (const [name, part] of Object.entries(parts)) {
      part.far = far[name].meshes;
    }
    cache.set(type, parts);
  }

  const joints = {};
  for (const [name, part] of Object.entries(parts)) {
    const joint = new THREE.Group();
    joint.name = name;
    const origin = part.parent ? parts[part.parent].pivot : [0, 0, 0];
    joint.position.set(...part.pivot.map((v, i) => v - origin[i]));
    const level = (meshes) => {
      const group = new THREE.Group();
      for (const [material, geometry] of meshes) {
        group.add(new THREE.Mesh(geometry, materials[material]));
      }
      return group;
    };
    const lod = new THREE.LOD();
    lod.addLevel(level(part.meshes), 0);
    lod.addLevel(level(part.far), LOD_DISTANCE);
    joint.add(lod);
    (part.parent ? joints[part.parent] : root).add(joint);
    joints[name] = joint;
  }
  return joints;
}
