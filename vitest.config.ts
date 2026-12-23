import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./apps/web/src", import.meta.url))
    }
  },
  test: {
    projects: [
      {
        test: {
          name: "node",
          environment: "node",
          include: ["apps/api/test/**/*.test.ts", "packages/shared/test/**/*.test.ts"]
        }
      },
      {
        test: {
          name: "web",
          environment: "jsdom",
          include: ["apps/web/test/**/*.test.{ts,tsx}"],
          setupFiles: ["./apps/web/test/setup.ts"]
        }
      }
    ]
  }
});
