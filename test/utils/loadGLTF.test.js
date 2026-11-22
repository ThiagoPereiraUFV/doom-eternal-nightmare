import { describe, it, expect, vi } from "vitest";

const loadAsync = vi.fn();
const setMeshoptDecoder = vi.fn(function () {
  return this;
});
vi.mock("three/addons/loaders/GLTFLoader.js", () => ({
  GLTFLoader: class {
    setMeshoptDecoder = setMeshoptDecoder;
    loadAsync = loadAsync;
  },
}));
vi.mock("three/addons/libs/meshopt_decoder.module.js", () => ({
  MeshoptDecoder: { name: "decoder" },
}));

const { loadGLTF } = await import("../../src/utils/loadGLTF.js");

describe("loadGLTF", () => {
  it("loads through a loader that has the meshopt decoder attached", async () => {
    // The build compresses every GLB with meshopt; without the decoder they fail.
    expect(setMeshoptDecoder).toHaveBeenCalledWith({ name: "decoder" });
    loadAsync.mockResolvedValue({ scene: "scene" });
    await expect(loadGLTF("model.glb")).resolves.toEqual({ scene: "scene" });
    expect(loadAsync).toHaveBeenCalledWith("model.glb");
  });
});
