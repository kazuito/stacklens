import "./style.css";
import { applyLogo3d } from "./lib/logo-3d";
import { applyTheme, storedTheme } from "./lib/theme";

applyTheme(storedTheme());
applyLogo3d();

// Chrome shows the popup at its load event, which static imports delay and dynamic ones don't
import("./main");
