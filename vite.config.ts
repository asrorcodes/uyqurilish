import { defineConfig } from "vite";
import type { UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default ({ mode, command }: { mode: string; command?: string }): UserConfig => {
  const isTest = mode === "test";
  const isBuild = command === "build";
  
  return defineConfig({
    // base faqat build jarayonida ishlatiladi (production)
    // development server'da base "/" bo'ladi
    base: isBuild ? (isTest ? "/test/" : "/dev/") : "/",
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      outDir: isTest ? "dist-test" : "dist-dev",
    },
  });
};
