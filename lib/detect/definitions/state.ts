import type { Definition } from "../definition";
import { globalVersion, readProp, versionString, win } from "../page";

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

const NUQS_ADAPTER_KEYS = ["useAdapter", "defaultOptions", "processUrlSearchParams"];

const isNuqsAdapter = (value: Record<string, unknown>) =>
  typeof value.useAdapter === "function" &&
  Object.keys(value).every((key) => NUQS_ADAPTER_KEYS.includes(key));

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
  {
    id: "nuqs",
    name: "nuqs",
    category: "state",
    signals: [
      { global: "__NuqsAdapterContext" },
      { global: "history.nuqs.adapters" },
      {
        context: (value) => isNuqsAdapter(value) && Object.keys(value).length > 1,
        label: "React context holding a nuqs adapter",
      },
      /** nuqs 2.0–2.3 provides a bare `{ useAdapter }` */
      {
        context: (value) => isNuqsAdapter(value) && Object.keys(value).length === 1,
        label: "React context holding only a useAdapter hook",
        likely: true,
      },
    ],
    version: [
      {
        label: "history.nuqs.version",
        read: () => {
          const version = versionString(readProp(win, "history.nuqs.version"));
          return version?.startsWith("0.0.0-") ? undefined : version;
        },
      },
      globalVersion("history.__nuqs_patched"),
    ],
  },
];
