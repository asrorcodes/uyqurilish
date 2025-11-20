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
      
      // 🚀 Bundle'ni maksimal optimizatsiya qilish
      target: "es2017",
      cssCodeSplit: true,
      sourcemap: false,
      minify: "esbuild", // tez va eng yaxshi

      rollupOptions: {
        output: {
          // 🚀 Manual chunk – bundle bo'linishi → yuklanish tezlashadi
          manualChunks(id) {
            if (id.includes("node_modules")) {
              // React va barcha React dependency'larini bir chunk'da saqlash (majburiy)
              // Bu React dependency resolution muammosini hal qiladi
              // React dependency'larini birinchi tekshirish kerak (priority)
              if (
                id.includes("react") || 
                id.includes("react-dom") || 
                id.includes("scheduler") ||
                id.includes("react-router") ||
                id.includes("react-hook-form") ||
                id.includes("@hookform")
              ) {
                return "react-vendor";
              }
              if (id.includes("@radix-ui")) {
                return "ui-vendor";
              }
              if (id.includes("axios") || id.includes("zustand")) {
                return "utils-vendor";
              }
              return "vendor";
            }
          },
        },
      },

      // 🚀 1000 kb ogohlantirishni pasaytirish
      chunkSizeWarningLimit: 1200,
    },

    // 🚀 Dev serverni tezlashtirish
    server: {
      hmr: true,
      open: false,
    },

    // 🚀 Production uchun extra optimize
    esbuild: {
      legalComments: "none",
      drop: mode === "production" ? ["console", "debugger"] : [],
      treeShaking: true,
    },
  });
};
