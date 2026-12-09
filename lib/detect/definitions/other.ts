import type { Definition } from "../definition";
import { readProp, win } from "../page";

export const otherDefinitions: Definition[] = [
  {
    id: "datadog-rum",
    name: "Datadog RUM",
    category: "other",
    signals: [
      {
        when: () =>
          typeof readProp(win, "DD_RUM.init") === "function" &&
          typeof readProp(win, "DD_RUM.addAction") === "function",
      },
      {
        script:
          /^https?:\/\/www\.datadoghq-browser-agent\.com\/datadog-rum(?:-v\d+)?(?:\.min)?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "akamai-mpulse",
    name: "Akamai mPulse",
    category: "other",
    signals: [{ script: /^https?:\/\/s\.go-mpulse\.net\/boomerang\/[\w-]+(?:[?#]|$)/ }],
  },
  {
    id: "onetrust",
    name: "OneTrust",
    category: "other",
    signals: [
      { script: /^https?:\/\/cdn\.cookielaw\.org\/scripttemplates\/otSDKStub\.js(?:[?#]|$)/ },
    ],
  },
  {
    id: "cookie-script",
    name: "CookieScript",
    category: "other",
    signals: [{ script: /^https?:\/\/cdn\.cookie-script\.com\/s\/[a-f0-9]{32}\.js(?:[?#]|$)/i }],
  },
  {
    id: "civic-cookie-control",
    name: "Civic Cookie Control",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/cc\.cdn\.civiccomputing\.com\/\d+\/cookieControl-[\w.]+\.min\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "hls-js",
    name: "hls.js",
    category: "other",
    when: () => typeof readProp(win, "Hls.isSupported") === "function",
    version: [{ global: "Hls.version" }],
  },
  {
    id: "plyr",
    name: "Plyr",
    category: "other",
    signals: [
      {
        when: () =>
          typeof readProp(win, "Plyr.setup") === "function" &&
          typeof readProp(win, "Plyr.supported") === "function",
      },
    ],
  },
  {
    id: "jw-player",
    name: "JW Player",
    category: "other",
    version: [
      () => {
        const player = readProp(win, "jwplayer");
        const version = readProp(player, "version");
        if (typeof player !== "function" || typeof version !== "string") return undefined;
        return version.match(/^\d+\.\d+\.\d+(?:-[\w.]+)?(?=\+|$)/)?.[0];
      },
    ],
  },
  {
    id: "yui",
    name: "YUI",
    category: "other",
    when: () =>
      typeof readProp(win, "YUI") === "function" && typeof readProp(win, "YUI.add") === "function",
    version: [{ global: "YUI.version" }],
  },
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
