import type { Definition } from "../definition";

export const otherDefinitions: Definition[] = [
  {
    id: "sentry",
    name: "Sentry",
    category: "other",
    signals: [{ global: "__SENTRY__" }],
    version: [{ global: "__SENTRY__.version" }, { global: "Sentry.SDK_VERSION" }],
  },
  {
    id: "statsig",
    name: "Statsig",
    category: "other",
    signals: [{ global: "__STATSIG__.StatsigClient" }],
    version: [{ global: "__STATSIG__.SDK_VERSION" }],
  },
];
