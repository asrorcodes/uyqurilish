import { defineConfig } from "vite";
import type { UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default ({ mode }: { mode: string }): UserConfig => {
  const isTest = mode === "test";
  return defineConfig({
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    base: isTest ? "/test/" : "/dev/",
    build: {
      outDir: isTest ? "dist-test" : "dist-dev",
    },
  });
};
