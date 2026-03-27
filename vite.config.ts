import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { visualizer } from "rollup-plugin-visualizer";

/** `npm run analyze` — bundle treemap: qaysi modul/chunk necha KB (gzip bilan) */
const isAnalyze = process.env.ANALYZE === "true";

export default ({ mode }: { mode: string; command?: string }) => {
  // Build output papkasini mode'ga qarab tanlash
  const getOutDir = () => {
    if (mode === "test") return "dist-test";
    if (mode === "development") return "dist-dev";
    return "dist"; // production yoki default
  };

  const outDir = getOutDir();

  return defineConfig({
    // Har doim "/" ishlatiladi, shunda PM2 bilan serve qilishda MIME type xatosi bo'lmaydi
    base: "/",
    plugins: [
      react(),
      ...(isAnalyze
        ? [
            visualizer({
              filename: path.resolve(__dirname, outDir, "stats.html"),
              template: "treemap",
              gzipSize: true,
              brotliSize: true,
              open: true,
              title: "ERP frontend — bundle tahlili (rollup-plugin-visualizer)",
            }),
          ]
        : []),
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      outDir,
      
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
              
              // React core va scheduler - aniq path bilan
              if (
                id.includes("/react/") || 
                id.includes("/react-dom/") || 
                id.includes("/scheduler/") ||
                id.includes("node_modules/react/") ||
                id.includes("node_modules/react-dom/") ||
                id.includes("node_modules/scheduler/")
              ) {
                return "react-vendor";
              }
              
              // React ecosystem packages
              if (
                id.includes("react-router") ||
                id.includes("react-hook-form") ||
                id.includes("@hookform") ||
                id.includes("@tanstack/react-virtual") ||
                id.includes("lucide-react") ||
                id.includes("recharts")
              ) {
                return "react-vendor";
              }
              
              // @radix-ui packages (React'ga bog'liq)
              if (id.includes("@radix-ui")) {
                return "react-vendor";
              }
              
              // React bilan ishlaydigan boshqa paketlar - aniq tekshirish
              if (id.includes("react") && !id.includes("react-native") && !id.includes("react-is")) {
                return "react-vendor";
              }
              
              // Utilities
              if (id.includes("axios") || id.includes("zustand")) {
                return "utils-vendor";
              }
              
              // Qolgan barcha dependency'lar ham react-vendor ga qo'shamiz
              // Bu vendor chunk'ida React dependency'lari bo'lmasligini ta'minlaydi
              return "react-vendor";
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
