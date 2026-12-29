import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tanstackStart(), react()],
  server: {
    port: 3000,
    strictPort: true,
    proxy: { "/api/contact": process.env.BACKEND_URL ?? "http://127.0.0.1:8000" },
    watch: { usePolling: process.env.VITE_USE_POLLING === "true", interval: 500 },
  },
});
