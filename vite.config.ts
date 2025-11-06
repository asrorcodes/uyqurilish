import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default ({ mode }: { mode: string; command?: string }) => {
  const isTest = mode === "test";

  return defineConfig({
    // Har doim "/" ishlatiladi, shunda PM2 bilan serve qilishda MIME type xatosi bo'lmaydi
    base: "/",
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
