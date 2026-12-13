import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["packages/**/tests/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@nirman/shared": path.resolve(__dirname, "packages/shared/src/index.ts"),
      "@nirman/database": path.resolve(__dirname, "packages/database/src/index.ts"),
      "@nirman/sales-knowledge": path.resolve(__dirname, "packages/sales-knowledge/src/index.ts"),
    },
  },
});
