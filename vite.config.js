import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { hudApiPlugin } from "./vite-hud-api.js";

export default defineConfig({
  plugins: [react(), hudApiPlugin()],
  base: "./",
});