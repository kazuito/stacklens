import type { Definition } from "../definition";
import { hasMethods, readProp, win } from "../page";

export const otherDefinitions: Definition[] = [
  {
    id: "litespeed-cache",
    name: "LiteSpeed Cache",
    category: "other",
    signals: [{ header: "x-litespeed-cache" }],
  },
  {
    id: "ketch",
    name: "Ketch",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/cdn\.ketchjs\.com\/ketchtag\/stable\/v\d+(?:\.\d+)*\/ketch-sdk\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "gladly-chat",
    name: "Gladly Chat",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/cdn\.gladly\.com\/assets\/chat-sdk\/apiBootstrap~[a-f\d]+\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "intercom",
    name: "Intercom",
    category: "other",
    signals: [{ script: /^https?:\/\/widget\.intercom\.io\/widget\/[a-z0-9]*(?:[?#]|$)/ }],
  },
  {
    id: "qualified",
    name: "Qualified",
    category: "other",
    signals: [{ script: /^https?:\/\/js\.qualified\.com\/qualified\.js(?:[?#]|$)/ }],
  },
  {
    id: "dynatrace-rum",
    name: "Dynatrace RUM",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/js-cdn\.dynatrace\.com\/jstag\/(?:[\w-]+\/)+[\w-]+_complete\.js(?:[?#]|$)/,
      },
      {
        when: ({ snapshot }) =>
          typeof readProp(win, "dynatrace.sendBizEvent") === "function" &&
          snapshot.scripts.some((url) => /\/ruxitagentjs_\w+_\d+\.js(?:[?#]|$)/.test(url)),
        label: "Dynatrace API with a ruxitagentjs script",
      },
    ],
  },
  {
    id: "new-relic-browser",
    name: "New Relic Browser",
    category: "other",
    signals: [
      {
        when: () =>
          typeof readProp(win, "newrelic.addPageAction") === "function" && !!readProp(win, "NREUM"),
        label: "window.newrelic and NREUM",
      },
    ],
    version: [
      {
        script:
          /^https?:\/\/js-agent\.newrelic\.com\/nr-(?:full|spa|lite|rum)-(\d+\.\d+\.\d+)(?:\.min)?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "datadog-rum",
    name: "Datadog RUM",
    category: "other",
    signals: [
      {
        when: () =>
          typeof readProp(win, "DD_RUM.init") === "function" &&
          typeof readProp(win, "DD_RUM.addAction") === "function",
        label: "window.DD_RUM API",
      },
      {
        script:
          /^https?:\/\/www\.datadoghq-browser-agent\.com\/(?:[\w-]+\/v\d+\/)?datadog-rum(?:-v\d+)?(?:\.min)?\.js(?:[?#]|$)/,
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
      {
        when: () =>
          typeof readProp(win, "OneTrust.GetDomainData") === "function" &&
          typeof readProp(win, "OneTrust.OnConsentChanged") === "function",
        label: "window.OneTrust API",
      },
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
    id: "cookiebot",
    name: "Cookiebot",
    category: "other",
    signals: [{ script: /^https?:\/\/consent\.cookiebot\.com\/uc\.js(?:[?#]|$)/ }],
  },
  {
    id: "cookiehub",
    name: "CookieHub",
    category: "other",
    signals: [{ script: /^https?:\/\/cdn\.cookiehub\.eu\/c2\/[a-f\d]{8}\.js(?:[?#]|$)/ }],
  },
  {
    id: "cookieyes",
    name: "CookieYes",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/cdn-cookieyes\.com\/client_data\/[a-f\d]+\/(?:banner|script)\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "osano",
    name: "Osano",
    category: "other",
    signals: [
      { script: /^https?:\/\/cmp\.osano\.com\/[\w-]+\/[\da-f-]{36}\/osano(?:-ui)?\.js(?:[?#]|$)/i },
    ],
  },
  {
    id: "termly",
    name: "Termly",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/app\.termly\.io\/(?:embed\.min\.js|resource-blocker\/[\da-f-]{36})(?:[?#]|$)/i,
      },
    ],
  },
  {
    id: "transcend",
    name: "Transcend Consent",
    category: "other",
    signals: [
      { script: /^https?:\/\/transcend-cdn\.com\/cm\/[\da-f-]{36}\/airgap\.js(?:[?#]|$)/i },
      {
        when: () =>
          hasMethods(win.airgap, "getPurposes", "getRequestPurposes", "getCookiePurposes"),
        label: "window.airgap API",
      },
    ],
  },
  {
    id: "trustarc",
    name: "TrustArc",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/consent\.trustarc\.com\/(?:notice|asset\/notice\.js(?:\/v\/[a-f\d]+)?)(?:[?#]|$)/,
      },
    ],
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
    id: "hcaptcha",
    name: "hCaptcha",
    category: "other",
    signals: [
      {
        when: () => hasMethods(win.hcaptcha, "render", "execute", "getResponse", "getRespKey"),
        label: "window.hcaptcha API",
      },
      {
        script:
          /^https?:\/\/(?:(?:js|www|cn1)\.)?hcaptcha\.com\/1\/(?:\w+\/)?(?:secure-)?api\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "sift",
    name: "Sift",
    category: "other",
    signals: [
      { when: () => win.Sift === "Sift", label: "window.Sift set by the Sift beacon" },
      { script: /^https?:\/\/cdn\.(?:sift|siftscience)\.com\/(?:s|js\/s-\d+)\.js(?:[?#]|$)/ },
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
        label: "window.Plyr API",
      },
    ],
  },
  {
    id: "jw-player",
    name: "JW Player",
    category: "other",
    version: [
      {
        label: "window.jwplayer.version",
        read: () => {
          const player = readProp(win, "jwplayer");
          const version = readProp(player, "version");
          if (typeof player !== "function" || typeof version !== "string") return undefined;
          return version.match(/^\d+\.\d+\.\d+(?:-[\w.]+)?(?=\+|$)/)?.[0];
        },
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
    id: "honeybadger",
    name: "Honeybadger",
    category: "other",
    signals: [
      {
        when: () =>
          hasMethods(
            readProp(win, "Honeybadger"),
            "configure",
            "notify",
            "addBreadcrumb",
            "setContext",
          ),
        label: "window.Honeybadger API",
      },
    ],
  },
  {
    id: "statsig",
    name: "Statsig",
    category: "other",
    signals: [{ global: "__STATSIG__.StatsigClient" }],
    version: [{ global: "__STATSIG__.SDK_VERSION" }],
  },
];
