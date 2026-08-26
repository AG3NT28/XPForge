import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  envPrefix: ["VITE_", "SUPABASE_"],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/icon-192.png", "icons/icon-512.png", "images/*"],
      manifest: {
        name: "XPForge — Realm Companion",
        short_name: "XPForge",
        description: "Retro RPG personal life management system — quests, concentration, fitness, finances, and discipline.",
        theme_color: "#161310",
        background_color: "#F5EFE0",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        shortcuts: [
          {
            name: "Enter Combat Arena",
            short_name: "Training",
            description: "Start workout combat session",
            url: "/workouts",
            icons: [{ src: "icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Ignite Focus Ritual",
            short_name: "Focus",
            description: "Start concentration session",
            url: "/focus",
            icons: [{ src: "icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Quaff +250ml Water",
            short_name: "The Well",
            description: "Quick log water draught",
            url: "/water",
            icons: [{ src: "icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Post Quest Bounty",
            short_name: "Quests",
            description: "Create a new bounty task",
            url: "/tasks",
            icons: [{ src: "icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Record Ledger Transaction",
            short_name: "Ledger",
            description: "Log income or expense",
            url: "/finances",
            icons: [{ src: "icons/icon-192.png", sizes: "192x192" }],
          },
        ],
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,jpg,jpeg,svg,woff2}"],
      },
    }),
  ],
  server: {
    host: true,
  },
});
