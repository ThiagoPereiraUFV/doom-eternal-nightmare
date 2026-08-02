import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.js"],
    include: ["test/**/*.test.js"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov", "html"],
      include: ["src/**/*.js"],
      // Excluded: WebGL rendering / rAF game-loop orchestration that only
      // makes sense driven by a real canvas + browser, not a unit test.
      exclude: [
        "src/core/Game.js",
        "src/rendering/Renderer.js",
        "src/rendering/MenuModelViewer.js",
      ],
      thresholds: {
        lines: 97,
        statements: 97,
        functions: 95,
        branches: 90,
      },
    },
  },
});
