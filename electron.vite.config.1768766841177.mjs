// electron.vite.config.ts
import { defineConfig } from "electron-vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
var __electron_vite_injected_dirname = "D:\\02. Areas\\Entertainment\\Minecraft World Manager";
var electron_vite_config_default = defineConfig({
  main: {
    build: {
      outDir: "dist-electron/main",
      rollupOptions: {
        input: {
          index: resolve(__electron_vite_injected_dirname, "app/electron/main/index.ts")
        }
      }
    }
  },
  preload: {
    build: {
      outDir: "dist-electron/preload",
      rollupOptions: {
        input: {
          index: resolve(__electron_vite_injected_dirname, "app/electron/preload/index.ts")
        }
      }
    }
  },
  renderer: {
    root: resolve(__electron_vite_injected_dirname, "app/renderer"),
    build: {
      outDir: "dist-electron/renderer",
      rollupOptions: {
        input: {
          index: resolve(__electron_vite_injected_dirname, "app/renderer/index.html")
        }
      }
    },
    plugins: [react()]
  }
});
export {
  electron_vite_config_default as default
};
