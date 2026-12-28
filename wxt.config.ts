import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";
import { logoFiles } from "./scripts/logo-files";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss(), logoFiles()],
  }),
  manifest: {
    name: "StackLens",
    description: "Inspect the frontend framework and key libraries of the current page.",
    homepage_url: "https://github.com/kazuito/stacklens",
    permissions: ["activeTab", "scripting"],
    action: { default_title: "StackLens" },
  },
});
