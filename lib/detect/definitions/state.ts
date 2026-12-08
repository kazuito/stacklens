import type { Definition } from "../definition";
import { win } from "../page";

export const stateDefinitions: Definition[] = [
  {
    id: "tanstack-query",
    name: "TanStack Query",
    category: "state",
    signals: [
      {
        context: (value) =>
          typeof value.getQueryCache === "function" && typeof value.getMutationCache === "function",
      },
      { global: "__TANSTACK_QUERY_CLIENT__" },
    ],
  },
  {
    id: "redux",
    name: "Redux",
    category: "state",
    signals: [
      {
        context: (value) =>
          typeof value.store?.getState === "function" &&
          typeof value.store.dispatch === "function" &&
          "subscription" in value,
      },
    ],
  },
  {
    id: "relay",
    name: "Relay",
    category: "state",
    signals: [{ context: (value) => typeof value.environment?.getStore === "function" }],
  },
  {
    id: "apollo",
    name: "Apollo Client",
    category: "state",
    signals: [
      { context: (value) => typeof value.client?.watchQuery === "function" },
      { global: "__APOLLO_CLIENT__" },
    ],
    version: [{ global: "__APOLLO_CLIENT__.version" }],
  },
  {
    id: "mobx",
    name: "MobX",
    category: "state",
    signals: [
      { global: "__mobxGlobals" },
      /** `isolateGlobalState` drops the count back to 0 and leaves `__mobxGlobals` unset */
      { when: () => typeof win.__mobxInstanceCount === "number" },
    ],
  },
];
