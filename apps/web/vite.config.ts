import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath } from "node:url";

const core = fileURLToPath(new URL("../../core", import.meta.url));

export default defineConfig(({ mode }) => ({
  // "artifact": build para o link de teste (caminhos relativos, sem service worker).
  base: mode === "artifact" ? "./" : "/",
  plugins: [
    react(),
    tailwindcss(),
    mode !== "artifact" && VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "AI Marketing Studio",
        short_name: "AI Studio",
        description: "Roteiros e vídeos de marketing para o seu produto, com 260 estilos.",
        lang: "pt-BR",
        theme_color: "#0a0a0a",
        background_color: "#0a0a0a",
        display: "standalone",
        start_url: "/app",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: { navigateFallback: "/index.html", globPatterns: ["**/*.{js,css,html,svg,png,woff2}"] },
    }),
  ],
  resolve: { alias: { "@core": core, "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { fs: { allow: [".", core] } },
}));
