import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    force: true,
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    // Au-dessus des attentes de 10 s utilisées dans les tests.
    testTimeout: 20000,
  },
});
