import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

export default defineConfig({
  publicDir: false,
  plugins: [
    dts({
      insertTypesEntry: true,
      bundleTypes: true,
      exclude: ["src/__tests__/**"],
    }),
    {
      name: "externalize-core-for-element",
      enforce: "pre",
      apply: "build",
      resolveId(source, importer) {
        if (source === "../index" && importer?.endsWith("/src/element/index.ts")) {
          return { id: "./streakr.js", external: true };
        }
        return null;
      },
    },
    {
      name: "copy-styles",
      closeBundle() {
        copyFileSync("src/component/streakr.css", "dist/streakr.css");
      },
    },
  ],
  build: {
    target: "es2020",
    lib: {
      entry: {
        index: resolve(import.meta.dirname, "src/index.ts"),
        presets: resolve(import.meta.dirname, "src/presets/index.ts"),
        element: resolve(import.meta.dirname, "src/element/index.ts"),
      },
      formats: ["es"],
      fileName: (_format, entryName) => (entryName === "index" ? "streakr.js" : `${entryName}.js`),
    },
    rolldownOptions: {
      output: {
        minify: true,
      },
    },
    sourcemap: true,
  },
});
