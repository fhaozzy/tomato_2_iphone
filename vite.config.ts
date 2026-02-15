import { defineConfig } from "vitest/config";

const repo = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "";
const base = process.env.GITHUB_ACTIONS === "true" && repo ? `/${repo}/` : "/";

export default defineConfig({
  base,
  server: {
    host: true,
    port: 5173
  },
  build: {
    target: "es2022"
  },
  test: {
    include: ["tests/unit/**/*.spec.ts"]
  }
});
