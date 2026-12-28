import type { Definition } from "../definition";
import { analyticsDefinitions } from "./analytics";
import { animationDefinitions } from "./animation";
import { browserLibraryDefinitions } from "./browser-libraries";
import { browserRuntimeDefinitions } from "./browser-runtimes";
import { browserUiDefinitions } from "./browser-ui";
import { buildDefinitions } from "./build";
import { componentDefinitions } from "./components";
import { frameworkDefinitions } from "./frameworks";
import { graphicsDefinitions } from "./graphics";
import { graphicsApiDefinitions } from "./graphics-apis";
import { libraryApiDefinitions } from "./library-apis";
import { mediaDefinitions } from "./media";
import { otherDefinitions } from "./other";
import { publishingDefinitions } from "./publishing";
import { reactDefinitions } from "./react";
import { runtimeDefinitions } from "./runtimes";
import { serverDefinitions } from "./servers";
import { serviceDefinitions } from "./services";
import { stateDefinitions } from "./state";
import { stylingDefinitions } from "./styling";
import { uiKitDefinitions } from "./ui-kits";
import { vueDefinitions } from "./vue";

/** Evaluated in order: a definition can rely on `ctx.has()` only for ids listed before it. */
export const definitions: Definition[] = [
  ...reactDefinitions,
  ...vueDefinitions,
  ...frameworkDefinitions,
  ...stylingDefinitions,
  ...componentDefinitions,
  ...uiKitDefinitions,
  ...animationDefinitions,
  ...graphicsDefinitions,
  ...stateDefinitions,
  ...buildDefinitions,
  ...analyticsDefinitions,
  ...otherDefinitions,
  ...browserLibraryDefinitions,
  ...browserUiDefinitions,
  ...browserRuntimeDefinitions,
  ...libraryApiDefinitions,
  ...graphicsApiDefinitions,
  ...mediaDefinitions,
  ...serviceDefinitions,
  ...publishingDefinitions,
  ...runtimeDefinitions,
  ...serverDefinitions,
];
