import type { Definition } from "../definition";
import { win } from "../page";

export function isRechartsStore(store: { getState: () => unknown }): boolean {
  try {
    const state = store.getState();
    return (
      typeof state === "object" &&
      state !== null &&
      "chartData" in state &&
      "cartesianAxis" in state
    );
  } catch {
    return false;
  }
}

export const stateDefinitions: Definition[] = [
  {
    id: "tanstack-query",
    name: "TanStack Query",
    category: "state",
    signals: [
      {
        context: (value) =>
          typeof value.getQueryCache === "function" && typeof value.getMutationCache === "function",
        label: "React context holding a QueryClient",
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
          "subscription" in value &&
          !isRechartsStore(value.store),
        label: "React context holding a Redux store",
      },
    ],
  },
  {
    id: "relay",
    name: "Relay",
    category: "state",
    signals: [
      {
        context: (value) => typeof value.environment?.getStore === "function",
        label: "React context holding a Relay environment",
      },
    ],
  },
  {
    id: "apollo",
    name: "Apollo Client",
    category: "state",
    signals: [
      {
        context: (value) => typeof value.client?.watchQuery === "function",
        label: "React context holding an Apollo Client",
      },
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
      {
        when: () => typeof win.__mobxInstanceCount === "number",
        label: "window.__mobxInstanceCount",
      },
    ],
  },
];
