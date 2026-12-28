import "./style.css";
import { applyLogo3d } from "./lib/logo-3d";
import { applyTheme, storedTheme } from "./lib/theme";

applyTheme(storedTheme());
applyLogo3d();

// Chrome shows the popup at its load event, which static imports delay and dynamic ones don't
import("./main").catch((error: unknown) => {
  console.error(error);
  const message = document.createElement("p");
  message.role = "alert";
  message.className = "grid min-h-72 place-items-center px-8 text-center text-label text-fg-muted";
  message.textContent = "StackLens couldn't start. Close this popup and open it again.";
  document.getElementById("root")?.replaceChildren(message);
});
