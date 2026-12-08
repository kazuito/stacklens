import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: "Stack Lens",
    description: "Inspect the frontend framework and key libraries of the current page.",
    permissions: ["activeTab", "scripting"],
    action: { default_title: "Stack Lens" },
  },
});
