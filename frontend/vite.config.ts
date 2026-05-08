import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Required for file:// protocol loading in packaged Electron
  base: "./",
  server: {
    host: true,
    port: 5173,
    // Dev proxy only when not running inside Electron
    proxy: process.env.VITE_API_URL
      ? undefined
      : {
          "/api": {
            target: "http://localhost:8000",
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api/, ""),
          },
        },
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
  },
});
