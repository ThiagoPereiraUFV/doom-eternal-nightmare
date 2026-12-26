import * as THREE from "three";
import { GameConfig } from "../config/GameConfig.js";
import { surface } from "../models/textures.js";
import { torchParts } from "./torch.js";

/** Torch lights shaded at once. Every extra one costs on every pixel. */
const ACTIVE_TORCHES = 5;
/** Distance over which the farthest lit torch fades before it is switched off. */
const TORCH_FADE = 2;

/** Unit offsets to the four neighbouring tiles. */
const FACES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function scaleUVs(geometry, u, v) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }
}

/**
 * MapRenderer — builds and manages the 3D map geometry and torch lights.
 */
export class MapRenderer {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this._scene = scene;
    this._mapGroup = new THREE.Group();
    scene.add(this._mapGroup);

    this._wallLights = [];
    this._buildMaterials();
  }

  _buildMaterials() {
    // Walls, floor and ceiling fill the screen, so they use diffuse-only
    // lighting; the detail is in the colour texture.
    const wall = (recipe, color) =>
      new THREE.MeshLambertMaterial({
        color,
        map: surface(recipe, 512).map,
      });
    this._wallMats = {
      concrete: wall("concrete", 0x9a9a96),
      brick: wall("brick", 0xb59a8c),
      metal: wall("plate", 0x6c7884),
      stone: wall("stone", 0x9c9684),
    };
    this._floorMat = wall("flags", 0x6e6a62);
    this._ceilMat = wall("concrete", 0x3c3c48);
    this._torch = torchParts();
  }

  /**
   * Build instanced 3D geometry from a 2D tile map.
   * @param {number[][]} map
   */
  build(map) {
    this._mapGroup.clear();
    for (const { light } of this._wallLights) {
      this._scene.remove(light);
    }
    this._wallLights = [];

    const rows = map.length;
    const cols = map[0].length;
    const WALL_H = GameConfig.MAP.CEILING_HEIGHT;
    const typeNames = ["", "concrete", "brick", "metal", "stone"];

    // Floor
    const floorGeo = new THREE.PlaneGeometry(cols, rows);
    scaleUVs(floorGeo, cols / 2, rows / 2);
    const floorMesh = new THREE.Mesh(floorGeo, this._floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(cols / 2, 0, rows / 2);
    floorMesh.receiveShadow = true;
    this._mapGroup.add(floorMesh);

    // Ceiling
    const ceilGeo = new THREE.PlaneGeometry(cols, rows);
    scaleUVs(ceilGeo, cols / 2, rows / 2);
    const ceilMesh = new THREE.Mesh(ceilGeo, this._ceilMat);
    ceilMesh.rotation.x = Math.PI / 2;
    ceilMesh.position.set(cols / 2, WALL_H, rows / 2);
    this._mapGroup.add(ceilMesh);

    // Collect wall instances per type
    const buckets = { concrete: [], brick: [], metal: [], stone: [] };
    const dummy = new THREE.Object3D();

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const tile = map[row][col];
        if (!tile) {
          continue;
        }
        const name = typeNames[tile] || "concrete";
        buckets[name].push({ col, row });
      }
    }

    // Torch lights on ~3% of walls, capped and picked at random across the
    // whole map so the cap doesn't cluster them in the first rows.
    const walls = Object.values(buckets).flat();
    const torchCount = Math.min(
      GameConfig.MAP.MAX_TORCH_LIGHTS,
      Math.round(walls.length * 0.03),
    );
    const palette = [0xff6600, 0xff4400, 0xff8800, 0xffaa00];
    // Shuffle, then prefer walls with a face onto open floor for the sconce.
    for (let i = 0; i < walls.length; i++) {
      const pick = i + Math.floor(Math.random() * (walls.length - i));
      [walls[i], walls[pick]] = [walls[pick], walls[i]];
    }
    const openFace = ({ col, row }) =>
      FACES.find(([dx, dz]) => map[row + dz]?.[col + dx] === 0);
    const spots = [
      ...walls.filter((w) => openFace(w)),
      ...walls.filter((w) => !openFace(w)),
    ];
    for (let i = 0; i < torchCount; i++) {
      const { col, row } = spots[i];
      const color = palette[Math.floor(Math.random() * palette.length)];
      const light = new THREE.PointLight(color, 1.8, 6);
      light.position.set(col + 0.5, WALL_H * 0.6, row + 0.5);
      const face = openFace(spots[i]);
      if (face) {
        const [dx, dz] = face;
        light.position.x += dx * 0.68;
        light.position.z += dz * 0.68;
        const torch = this._torch.create();
        torch.position.set(
          col + 0.5 + dx * 0.5,
          WALL_H * 0.5,
          row + 0.5 + dz * 0.5,
        );
        torch.rotation.y = Math.atan2(dx, dz);
        this._mapGroup.add(torch);
      }
      this._scene.add(light);
      this._wallLights.push({ light, base: 1.8 });
    }

    const baseGeo = new THREE.BoxGeometry(1, WALL_H, 1);
    // Side faces are WALL_H tall: repeat the texture instead of stretching it.
    scaleUVs(baseGeo, 1, WALL_H);
    for (const [typeName, walls] of Object.entries(buckets)) {
      if (!walls.length) {
        continue;
      }
      const instanced = new THREE.InstancedMesh(
        baseGeo,
        this._wallMats[typeName],
        walls.length,
      );
      instanced.castShadow = true;
      instanced.receiveShadow = true;
      walls.forEach(({ col, row }, i) => {
        dummy.position.set(col + 0.5, WALL_H / 2, row + 0.5);
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      });
      instanced.instanceMatrix.needsUpdate = true;
      this._mapGroup.add(instanced);
    }
  }

  /**
   * Flicker torch lights and light only those nearest the viewer. The number of
   * visible lights stays constant, so shaders are never recompiled mid-game.
   * @param {number} t - time in seconds
   * @param {number} [x] - viewer world X
   * @param {number} [z] - viewer world Z
   */
  updateLights(t, x = 0, z = 0) {
    const ranked = this._wallLights
      .map((torch) => ({
        torch,
        distance: Math.hypot(
          torch.light.position.x - x,
          torch.light.position.z - z,
        ),
      }))
      .sort((a, b) => a.distance - b.distance);
    const cutoff = ranked[ACTIVE_TORCHES]?.distance ?? Infinity;

    ranked.forEach(({ torch: { light, base }, distance }, i) => {
      light.visible = i < ACTIVE_TORCHES;
      const fade = Math.min(1, (cutoff - distance) / TORCH_FADE);
      const flicker =
        Math.sin(t * 7 + light.position.x * 17 + light.position.z * 5) * 0.35;
      light.intensity = (base + flicker) * Math.max(0, fade);
    });
  }
}
