import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so tests don't load the dev-server plugins.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "server/**/*.test.ts"],
    environment: "node",
    restoreMocks: true,
    unstubGlobals: true,
  },
});
