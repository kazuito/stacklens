import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./style.css";
import { detectBrowser } from "./lib/browser";
import { applyTheme, storedTheme } from "./lib/theme";

applyTheme(storedTheme());
detectBrowser();

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
