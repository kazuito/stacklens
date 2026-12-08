import type { Definition } from "../definition";

export const otherDefinitions: Definition[] = [
  {
    id: "sentry",
    name: "Sentry",
    category: "other",
    signals: [{ global: "__SENTRY__" }],
    version: [{ global: "__SENTRY__.version" }, { global: "Sentry.SDK_VERSION" }],
  },
];
