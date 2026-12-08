import type { Definition } from "../definition";
import { animationDefinitions } from "./animation";
import { buildDefinitions } from "./build";
import { componentDefinitions } from "./components";
import { frameworkDefinitions } from "./frameworks";
import { reactDefinitions } from "./react";
import { stateDefinitions } from "./state";
import { stylingDefinitions } from "./styling";
import { vueDefinitions } from "./vue";

/** Evaluated in order: a definition can rely on `ctx.has()` only for ids listed before it. */
export const definitions: Definition[] = [
  ...reactDefinitions,
  ...vueDefinitions,
  ...frameworkDefinitions,
  ...stylingDefinitions,
  ...componentDefinitions,
  ...animationDefinitions,
  ...stateDefinitions,
  ...buildDefinitions,
];
