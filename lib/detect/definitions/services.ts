import { type Definition, derive, type Signal } from "../definition";
import {
  embeddedVersion,
  globalVersion,
  hasMethods,
  readProp,
  scriptMatch,
  versionString,
  win,
} from "../page";

function api(path: string, ...methods: string[]): Signal {
  return {
    label: `window.${path} API`,
    when: () => hasMethods(readProp(win, path), ...methods),
  };
}

/** Keep customer IDs and opaque tokens in the script path out of shared reports. */
function scopedScript(label: string, pattern: RegExp): Signal {
  return { label, when: ({ snapshot }) => scriptMatch(snapshot, pattern) };
}

const prebid = derive(() => {
  const registered = readProp(win, "_pbjsGlobals");
  const names = Array.isArray(registered) ? registered.slice(0, 20) : [];
  for (const name of ["pbjs", ...names]) {
    if (typeof name !== "string" || !/^[\w$]+$/.test(name)) continue;
    const candidate = readProp(win, name);
    if (hasMethods(candidate, "requestBids", "addAdUnits")) return candidate;
  }
});

export const serviceDefinitions: Definition[] = [
  {
    id: "recaptcha",
    name: "reCAPTCHA",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/(?:www\.)?(?:google\.com|recaptcha\.net)\/recaptcha\/(?:api|enterprise)\.js(?:[?#]|$)/,
      },
      {
        label: "grecaptcha API and ___grecaptcha_cfg",
        when: () =>
          !!readProp(win, "___grecaptcha_cfg") &&
          (hasMethods(win, "grecaptcha.render", "grecaptcha.execute") ||
            hasMethods(win, "grecaptcha.enterprise.render", "grecaptcha.enterprise.execute")),
      },
    ],
  },
  {
    id: "cloudflare-turnstile",
    name: "Cloudflare Turnstile",
    category: "other",
    signals: [
      { script: /^https?:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js(?:[?#]|$)/ },
      api("turnstile", "render", "getResponse", "remove"),
    ],
  },
  {
    id: "google-adsense",
    name: "Google AdSense",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js(?:[?#]|$)/,
      },
      { selector: 'ins.adsbygoogle[data-ad-client^="ca-pub-"]' },
    ],
  },
  {
    id: "funding-choices",
    name: "Funding Choices",
    category: "other",
    signals: [
      scopedScript(
        "fundingchoicesmessages.google.com script",
        /^https?:\/\/fundingchoicesmessages\.google\.com\/(?:f|i|p)\/[\w-]+=*(?:[?#]|$)/,
      ),
      { selector: 'iframe[name="googlefcPresent"], iframe[name="googlefcLoaded"]' },
    ],
  },
  {
    id: "prebid",
    name: "Prebid.js",
    category: "analytics",
    signals: [{ label: "Prebid requestBids and addAdUnits API", when: prebid }],
    version: [
      {
        label: "Prebid API version",
        read: (ctx) => {
          const version = readProp(prebid(ctx), "version");
          return typeof version === "string" ? versionString(version.replace(/^v/, "")) : undefined;
        },
      },
    ],
  },
  {
    id: "criteo",
    name: "Criteo",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:static\.criteo\.net|dynamic\.criteo\.com)\/js\/ld\/ld\.js(?:[?#]|$)/,
      },
      { script: /^https?:\/\/static\.criteo\.net\/js\/ld\/publishertag\.js(?:[?#]|$)/ },
      api("Criteo", "RequestBids", "SetDFPKeyValueTargeting"),
    ],
  },
  {
    id: "taboola",
    name: "Taboola",
    category: "analytics",
    signals: [
      scopedScript(
        "cdn.taboola.com loader.js",
        /^https?:\/\/cdn\.taboola\.com\/libtrc\/[\w.-]+\/loader\.js(?:[?#]|$)/,
      ),
      scopedScript(
        "cdn.taboola.com tfa.js",
        /^https?:\/\/cdn\.taboola\.com\/libtrc\/unip\/\d+\/tfa\.js(?:[?#]|$)/,
      ),
      {
        label: "Taboola queue and TRCImpl.global",
        when: () => hasMethods(win, "_taboola.push") && !!readProp(win, "TRCImpl.global"),
      },
    ],
  },
  {
    id: "outbrain",
    name: "Outbrain",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/widgets\.outbrain\.com\/outbrain\.js(?:[?#]|$)/ },
      { script: /^https?:\/\/amplify\.outbrain\.com\/cp\/obtp\.js(?:[?#]|$)/ },
    ],
  },
  {
    id: "usercentrics",
    name: "Usercentrics",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/(?:app|web\.cmp)\.usercentrics\.eu\/(?:browser-ui\/latest\/|ui\/)?loader\.js(?:[?#]|$)/,
      },
      { script: /^https?:\/\/app\.usercentrics\.eu\/latest\/bundle\.js(?:[?#]|$)/ },
      api("UC_UI", "getServicesBaseInfo", "showSecondLayer"),
    ],
    version: [
      {
        script:
          /^https?:\/\/app\.usercentrics\.eu\/browser-ui\/(\d+\.\d+\.\d+)\/index\.module\.js(?:[?#]|$)/,
      },
      { script: /^https?:\/\/web\.cmp\.usercentrics\.eu\/ui\/v\/(\d+\.\d+\.\d+)\// },
    ],
  },
  {
    id: "iubenda",
    name: "iubenda",
    category: "other",
    signals: [
      {
        script: /^https?:\/\/cdn\.iubenda\.com\/cs\/(?:(?:beta|stable)\/)?iubenda_cs\.js(?:[?#]|$)/,
      },
      scopedScript(
        "iubenda site script",
        /^https?:\/\/(?:cdn\.iubenda\.com\/cs|cs\.iubenda\.com)\/(?:autoblocking|sync)\/\d+\.js(?:[?#]|$)/,
      ),
      api("_iub.cs.api", "openPreferences"),
    ],
    version: [globalVersion("_iub.cs.VERSION")],
  },
  {
    id: "didomi",
    name: "Didomi",
    category: "other",
    signals: [
      scopedScript(
        "sdk.privacy-center.org loader.js",
        /^https?:\/\/sdk\.privacy-center\.org\/(?:[\w-]+\/)+loader\.js(?:[?#]|$)/,
      ),
      api("Didomi", "getUserConsentStatusForVendor", "getUserConsentStatusForPurpose"),
    ],
  },
  {
    id: "axeptio",
    name: "Axeptio",
    category: "other",
    signals: [
      { script: /^https?:\/\/static\.axept\.io\/(?:tcf\/)?sdk(?:-slim)?\.js(?:[?#]|$)/ },
      api("axeptioSDK", "on", "openCookies"),
    ],
  },
  {
    id: "klaro",
    name: "Klaro",
    category: "other",
    signals: [
      api("klaro", "getManager", "show"),
      {
        script:
          /^https?:\/\/cdn\.kiprotect\.com\/klaro\/(?:latest|v?\d+\.\d+(?:\.\d+)?)\/klaro(?:-no-css)?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "cookiefirst",
    name: "CookieFirst",
    category: "other",
    signals: [
      scopedScript(
        "consent.cookiefirst.com script",
        /^https?:\/\/consent\.cookiefirst\.com\/(?:sites\/[\w.-]+\/)?(?:banner|consent)\.js(?:[?#]|$)/,
      ),
      api("CookieFirst", "acceptAllCategories", "acceptCategory"),
    ],
  },
  {
    id: "crazy-egg",
    name: "Crazy Egg",
    category: "analytics",
    signals: [
      scopedScript(
        "script.crazyegg.com tracking script",
        /^https?:\/\/script\.crazyegg\.com\/pages\/scripts\/\d+\/\d+\.js(?:[?#]|$)/,
      ),
    ],
  },
  {
    id: "mouseflow",
    name: "Mouseflow",
    category: "analytics",
    signals: [
      scopedScript(
        "cdn.mouseflow.com project script",
        /^https?:\/\/cdn\.mouseflow\.com\/projects\/[\da-f-]{36}\.js(?:[?#]|$)/i,
      ),
      api("mouseflow", "start", "stop", "isRecording"),
    ],
  },
  {
    id: "lucky-orange",
    name: "Lucky Orange",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/tools\.luckyorange\.com\/core\/lo\.js(?:[?#]|$)/ },
      {
        script:
          /^https?:\/\/(?:d\.luckyorange\.com|d10lpsik1i8c69\.cloudfront\.net)\/w\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "smartlook",
    name: "Smartlook",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/web-sdk\.smartlook\.com\/recorder\.js(?:[?#]|$)/ },
      { script: /^https?:\/\/rec\.smartlook\.com\/recorder\.js(?:[?#]|$)/ },
    ],
  },
  {
    id: "statcounter",
    name: "Statcounter",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:www\.|secure\.)?statcounter\.com\/counter\/counter(?:_xhtml)?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "treasure-data",
    name: "Treasure Data",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/cdn\.treasuredata\.com\/sdk\/(?:\d+(?:\.\d+)*\/)?td(?:\.min)?\.js(?:[?#]|$)/,
      },
      api("Treasure.prototype", "trackEvent", "trackPageview"),
    ],
    version: [
      {
        label: "window.Treasure.version",
        read: () =>
          hasMethods(win, "Treasure")
            ? versionString(readProp(win, "Treasure.version"))
            : undefined,
      },
    ],
  },
  {
    id: "karte",
    name: "KARTE",
    category: "analytics",
    signals: [
      scopedScript(
        "cdn-blocks.karte.io script",
        /^https?:\/\/cdn-blocks\.karte\.io\/[\w-]+\/(?:[\w.-]+\/)*[\w.-]+\.js(?:[?#]|$)/,
      ),
      scopedScript(
        "cdn-edge.karte.io tracker",
        /^https?:\/\/cdn-edge\.karte\.io\/[\w-]+\/edge\.js(?:[?#]|$)/,
      ),
      {
        label: "KARTE tracker and load flag",
        when: () => !!readProp(win, "__karte_tracker") && !!readProp(win, "__karte_loaded"),
      },
    ],
  },
  {
    id: "ab-tasty",
    name: "AB Tasty",
    category: "analytics",
    signals: [
      scopedScript(
        "try.abtasty.com tag",
        /^https?:\/\/try\.abtasty\.com\/[a-f\d]{32}\.js(?:[?#]|$)/i,
      ),
      api("ABTasty", "getTestsOnPage", "getCampaignHistory"),
    ],
  },
  {
    id: "adobe-target",
    name: "Adobe Target",
    category: "analytics",
    signals: [api("adobe.target", "getOffer", "applyOffer")],
    version: [globalVersion("adobe.target.VERSION")],
  },
  {
    id: "kameleoon",
    name: "Kameleoon",
    category: "analytics",
    signals: [
      scopedScript(
        "Kameleoon hosted engine",
        /^https?:\/\/[\w-]+\.kameleoon\.(?:com|eu|io)\/(?:kameleoon|engine)\.js(?:[?#]|$)/,
      ),
      api("Kameleoon.API.Core", "enableLegalConsent", "runWhenConditionTrue"),
    ],
    version: [globalVersion("Kameleoon.Gatherer.SCRIPT_VERSION")],
  },
  {
    id: "launchdarkly",
    name: "LaunchDarkly",
    category: "analytics",
    signals: [
      api("LDClient", "initialize", "basicLogger"),
      { script: /^https?:\/\/app\.launchdarkly\.com\/snippets\/ldclient\.min\.js(?:[?#]|$)/ },
    ],
    version: [
      {
        label: "window.LDClient.version",
        read: () =>
          hasMethods(win, "LDClient.initialize")
            ? versionString(readProp(win, "LDClient.version"))
            : undefined,
      },
    ],
  },
  {
    id: "pendo",
    name: "Pendo",
    category: "analytics",
    signals: [
      scopedScript(
        "cdn.pendo.io pendo.js",
        /^https?:\/\/cdn(?:\.[a-z]+)?\.pendo\.io\/agent\/static\/[\w-]+\/pendo\.js(?:[?#]|$)/,
      ),
      api("pendo", "initialize", "getVersion"),
      api("pendo", "initialize", "identify"),
    ],
    version: [embeddedVersion("pendo.VERSION")],
  },
  {
    id: "braze",
    name: "Braze",
    category: "analytics",
    signals: [
      api("braze", "initialize", "openSession", "logCustomEvent"),
      api("appboy", "initialize", "openSession", "logCustomEvent"),
    ],
    version: [
      {
        script:
          /^https?:\/\/js\.appboycdn\.com\/web-sdk\/(\d+\.\d+(?:\.\d+)?)\/(?:braze|appboy)(?:\.core|\.no-amd)?(?:\.min)?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "onesignal",
    name: "OneSignal",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/cdn\.onesignal\.com\/sdks\/(?:web\/v\d+\/)?OneSignalSDK(?:\.page)?\.js(?:[?#]|$)/,
      },
      api("OneSignal", "init", "showSlidedownPrompt"),
      api("OneSignal", "init", "Slidedown.promptPush"),
    ],
  },
  {
    id: "bugsnag",
    name: "Bugsnag",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/d2wy8f7a9ursnm\.cloudfront\.net\/v\d+(?:\.\d+){0,2}\/bugsnag(?:\.min)?\.js(?:[?#]|$)/,
      },
      api("Bugsnag", "start", "notify", "addOnError"),
    ],
  },
  {
    id: "elastic-apm",
    name: "Elastic APM",
    category: "other",
    signals: [api("elasticApm", "init", "startTransaction", "captureError")],
  },
  {
    id: "application-insights",
    name: "Application Insights",
    category: "other",
    signals: [
      api("appInsights", "addTelemetryInitializer", "trackPageView", "trackException"),
      {
        script:
          /^https?:\/\/(?:js\d?(?:\.cdn)?\.monitor\.azure\.com|js\d?\.cdn\.applicationinsights\.io|az416426\.vo\.msecnd\.net)\/(?:scripts\/[ab]|next)\/ai\.\d+(?:\.\d+){0,2}(?:\.gbl)?(?:\.min)?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "zendesk",
    name: "Zendesk",
    category: "other",
    signals: [{ script: /^https?:\/\/static\.zdassets\.com\/ekr\/snippet\.js(?:[?#]|$)/ }],
  },
  {
    id: "tawk-to",
    name: "Tawk.to",
    category: "other",
    signals: [
      scopedScript("embed.tawk.to widget", /^https?:\/\/embed\.tawk\.to\/[\w-]+\/[\w-]+(?:[?#]|$)/),
      api("Tawk_API", "maximize", "minimize", "isChatOngoing"),
    ],
  },
  {
    id: "crisp",
    name: "Crisp",
    category: "other",
    signals: [
      { script: /^https?:\/\/client\.crisp\.chat\/l\.js(?:[?#]|$)/ },
      {
        label: "$crisp queue and CRISP_WEBSITE_ID",
        when: () =>
          hasMethods(win, "$crisp.push") && typeof readProp(win, "CRISP_WEBSITE_ID") === "string",
      },
    ],
  },
  {
    id: "livechat",
    name: "LiveChat",
    category: "other",
    signals: [
      { script: /^https?:\/\/cdn\.livechatinc\.com\/tracking\.js(?:[?#]|$)/ },
      api("LiveChatWidget", "call", "get", "on"),
    ],
  },
  {
    id: "tidio",
    name: "Tidio",
    category: "other",
    signals: [
      scopedScript(
        "code.tidio.co chat script",
        /^https?:\/\/code\.tidio\.co\/[a-z\d]{32}\.js(?:[?#]|$)/i,
      ),
      api("tidioChatApi", "open", "close", "messageFromVisitor"),
    ],
  },
  {
    id: "jivochat",
    name: "JivoChat",
    category: "other",
    signals: [
      scopedScript(
        "JivoChat widget",
        /^https?:\/\/code\.(?:jivosite\.com|jivo\.ru)\/widget\/[\w-]+(?:[?#]|$)/,
      ),
      api("jivo_api", "open", "close", "sendMessage"),
    ],
  },
  {
    id: "drift",
    name: "Drift",
    category: "other",
    signals: [
      scopedScript(
        "js.driftt.com include script",
        /^https?:\/\/js\.driftt\.com\/include\/\d+\/[\w-]+\.js(?:[?#]|$)/,
      ),
      api("drift", "identify", "page", "show", "hide"),
    ],
  },
  {
    id: "google-identity-services",
    name: "Google Identity Services",
    category: "other",
    signals: [
      { script: /^https?:\/\/accounts\.google\.com\/gsi\/client(?:[?#]|$)/ },
      api("google.accounts.id", "initialize", "prompt", "renderButton"),
    ],
  },
  {
    id: "facebook-sdk",
    name: "Facebook SDK",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/connect\.facebook\.net\/[a-z]{2}_[A-Z]{2}\/sdk(?:\/xfbml\.customerchat)?\.js(?:[?#]|$)/,
      },
      api("FB", "init", "api", "getLoginStatus"),
    ],
  },
  {
    id: "clerk",
    name: "Clerk",
    category: "other",
    when: () => hasMethods(win, "Clerk.openSignIn", "Clerk.openSignUp"),
    signals: [{ global: "Clerk.openSignIn" }],
    version: [globalVersion("Clerk.version")],
  },
  {
    id: "stripe-js",
    name: "Stripe.js",
    category: "other",
    signals: [{ script: /^https?:\/\/js\.stripe\.com\/(?:v[23]\/?|[a-z]+\/stripe\.js)(?:[?#]|$)/ }],
  },
  {
    id: "paypal-sdk",
    name: "PayPal SDK",
    category: "other",
    signals: [
      {
        script:
          /^https?:\/\/(?:www\.)?(?:sandbox\.)?paypal\.com\/(?:sdk\/js|web-sdk\/v\d+\/core)(?:[?#]|$)/,
      },
      api("paypal", "Buttons", "getCorrelationID"),
    ],
  },
  {
    id: "algolia",
    name: "Algolia",
    category: "other",
    version: [
      globalVersion("algoliasearch.version"),
      globalVersion("algoliasearch.apiClientVersion"),
      globalVersion("algoliasearch/lite.apiClientVersion"),
      globalVersion("__algolia.algoliasearch.version"),
    ],
  },
];
