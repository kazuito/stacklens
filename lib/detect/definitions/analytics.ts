import type { Definition } from "../definition";
import { hasMethods, readProp, versionString, win } from "../page";

/** gtag.js and gtm.js both register their tag ids (`G-…`, `GTM-…`, `AW-…`) on `google_tag_manager` */
function hasGoogleTag(pattern: RegExp): boolean {
  const tags = readProp(win, "google_tag_manager");
  return !!tags && typeof tags === "object" && Object.keys(tags).some((id) => pattern.test(id));
}

/** `gtag("config", id)` calls stay in `dataLayer` as `arguments` objects, even when gtag.js never loads */
function hasGtagConfig(pattern: RegExp): boolean {
  const layer = readProp(win, "dataLayer");
  return (
    Array.isArray(layer) &&
    layer.some(
      (entry) =>
        !!entry &&
        typeof entry === "object" &&
        entry[0] === "config" &&
        typeof entry[1] === "string" &&
        pattern.test(entry[1]),
    )
  );
}

function hasRequest(matches: (url: URL) => boolean): boolean {
  return performance.getEntriesByType("resource").some(({ name }) => {
    try {
      return matches(new URL(name));
    } catch {
      return false;
    }
  });
}

/** Sandboxed documents throw on `document.cookie` */
function readCookies(): string {
  try {
    return document.cookie;
  } catch {
    return "";
  }
}

/** The loaded SDK, not the queue stub of the install snippet */
function hasOpenAiPixel(): boolean {
  return hasMethods(win.oaiq, "measure") && readProp(win, "oaiq.__oaiqInitialized") !== undefined;
}

const googleAnalyticsHost =
  /^(?:www\.|region\d+\.)?google-analytics\.com$|^analytics\.google\.com$/;

export const analyticsDefinitions: Definition[] = [
  {
    id: "marfeel",
    name: "Marfeel",
    category: "analytics",
    signals: [{ script: /^https?:\/\/sdk\.mrf\.io\/statics\/marfeel-sdk(?:\.es5)?\.js(?:[?#]|$)/ }],
  },
  {
    id: "qualtrics-website-feedback",
    name: "Qualtrics Website Feedback",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:[\w-]+\.)*siteintercept\.qualtrics\.com\/(?:SIE\/|WRSiteInterceptEngine\/|dxjsmodule\/CoreModule\.js)(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "medallia-digital",
    name: "Medallia Digital",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/resources\.digital-cloud(?:-[\w-]+)?\.medallia\.com\/wdc[\w-]+\/\d+\/onsite\/(?:embed|generic\d+)\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "comscore",
    name: "Comscore",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:sb|b)\.scorecardresearch\.com\/(?:beacon\.js|cs\/\d+\/beacon\.js)(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "google-publisher-tag",
    name: "Google Publisher Tag",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:securepubads\.g\.doubleclick\.net|www\.googletagservices\.com)\/tag\/js\/gpt\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "amazon-publisher-services",
    name: "Amazon Publisher Services",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:c\.amazon-adsystem\.com\/aax2\/apstag\.js|client\.aps\.amazon-adsystem\.com\/publisher\.js)(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "permutive",
    name: "Permutive",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/[a-f\d-]{36}\.edge\.permutive\.app\/[a-f\d-]{36}-web\.js(?:[?#]|$)/ },
    ],
  },
  {
    id: "piano",
    name: "Piano",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/cdn\.(?:piano\.io|tinypass\.com)\/api\/tinypass\.min\.js(?:[?#]|$)/ },
    ],
  },
  {
    id: "tealium-iq",
    name: "Tealium iQ Tag Management",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/tags\.tiqcdn\.com\/utag\/[\w-]+\/[\w-]+\/[\w-]+\/utag\.js(?:[?#]|$)/ },
    ],
  },
  {
    id: "quantum-metric",
    name: "Quantum Metric",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/cdn\.quantummetric\.com\/(?:v1\/bootstrap|qscripts)\/quantum-[\w-]+\.js(?:[?#]|$)/,
      },
    ],
    version: [
      {
        script:
          /^https?:\/\/cdn\.quantummetric\.com\/v1\/instrumentation\/(\d+\.\d+\.\d+)\/quantum-[\w-]+\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "quantcast",
    name: "Quantcast Measure",
    category: "analytics",
    signals: [{ script: /^https?:\/\/(?:secure|edge)\.quantserve\.com\/quant\.js(?:[?#]|$)/ }],
  },
  {
    id: "optimizely",
    name: "Optimizely Web Experimentation",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/cdn\.optimizely\.com\/js\/\d+\.js(?:[?#]|$)/ },
      {
        when: () =>
          typeof readProp(win, "optimizely.get") === "function" &&
          typeof readProp(win, "optimizely.push") === "function",
        label: "window.optimizely API",
      },
    ],
  },
  {
    id: "parsely",
    name: "Parse.ly",
    category: "analytics",
    signals: [{ script: /^https?:\/\/cdn\.parsely\.com\/keys\/[^/?#]+\/p\.js(?:[?#]|$)/ }],
    version: [
      {
        label: "window.PARSELY.version",
        read: () => {
          if (typeof readProp(win, "PARSELY.onReady") !== "function") return undefined;
          const version = readProp(win, "PARSELY.version");
          return typeof version === "string" && /^\d+\.\d+/.test(version) ? version : undefined;
        },
      },
    ],
  },
  {
    id: "chartbeat",
    name: "Chartbeat",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/static\.chartbeat\.com\/js\/chartbeat(?:_(?:video|mab))?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "snowplow",
    name: "Snowplow",
    category: "analytics",
    signals: [
      {
        when: () => {
          const names = readProp(win, "GlobalSnowplowNamespace");
          return (
            Array.isArray(names) &&
            names.some((name) => typeof name === "string" && typeof win[name] === "function")
          );
        },
        label: "Snowplow tracker in GlobalSnowplowNamespace",
      },
      {
        when: () =>
          hasRequest(
            (url) =>
              /^https?:$/.test(url.protocol) &&
              url.pathname === "/com.snowplowanalytics.snowplow/tp2",
          ),
        label: "Snowplow collector request (/com.snowplowanalytics.snowplow/tp2)",
      },
    ],
    version: [
      {
        script:
          /^https?:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/snowplow\/(\d+\.\d+\.\d+)\/sp(?:\.min)?\.js(?:[?#]|$)/,
      },
      { script: /^https?:\/\/assets\.wogaa\.sg\/snowplow\/(\d+\.\d+\.\d+)\/sp\.js(?:[?#]|$)/ },
    ],
  },
  {
    id: "demandbase",
    name: "Demandbase",
    category: "analytics",
    signals: [{ script: /^https?:\/\/tag\.demandbase\.com\/[a-z\d]+\.min\.js(?:[?#]|$)/i }],
  },
  {
    id: "6sense",
    name: "6sense",
    category: "analytics",
    signals: [{ script: /^https?:\/\/j\.6sc\.co\/6si\.min\.js(?:[?#]|$)/ }],
  },
  {
    id: "the-trade-desk",
    name: "The Trade Desk",
    category: "analytics",
    signals: [{ script: /^https?:\/\/js\.adsrvr\.org\/up_loader\.\d+\.\d+\.\d+\.js(?:[?#]|$)/ }],
  },
  {
    id: "zoominfo-tag",
    name: "ZoomInfo Tag",
    category: "analytics",
    signals: [{ script: /^https?:\/\/js\.zi-scripts\.com\/zi-tag\.js(?:[?#]|$)/ }],
  },
  {
    id: "adobe-tags",
    name: "Adobe Experience Platform Tags",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/assets\.adobedtm\.com\/(?:[^/?#]+\/)+launch-[\w-]+(?:\.min)?\.js(?:[?#]|$)/,
      },
      {
        script:
          /^https?:\/\/assets\.adobedtm\.com\/[a-f\d]+\/satelliteLib-[a-f\d]+(?:\.min)?\.js(?:[?#]|$)/,
        mode: "Dynamic Tag Management",
      },
      {
        when: () =>
          typeof readProp(win, "_satellite.track") === "function" &&
          typeof readProp(win, "_satellite.getVar") === "function",
        label: "window._satellite API",
      },
    ],
  },
  {
    id: "adobe-analytics",
    name: "Adobe Analytics",
    category: "analytics",
    signals: [
      {
        when: () =>
          typeof readProp(win, "AppMeasurement") === "function" &&
          typeof readProp(win, "AppMeasurement.getInstance") === "function",
        label: "window.AppMeasurement",
        mode: "AppMeasurement",
      },
      {
        script:
          /^https?:\/\/assets\.adobedtm\.com\/extensions\/EP[a-f\d]+\/AppMeasurement(?:\.min)?\.js(?:[?#]|$)/,
        mode: "AppMeasurement",
      },
    ],
  },
  {
    id: "marketo-munchkin",
    name: "Marketo Munchkin",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/munchkin\.marketo\.net\/(?:\d+\/)?munchkin\.js(?:[?#]|$)/ },
      {
        when: () =>
          typeof readProp(win, "Munchkin.init") === "function" &&
          typeof readProp(win, "Munchkin.munchkinFunction") === "function",
        label: "window.Munchkin API",
      },
    ],
  },
  {
    id: "contentsquare",
    name: "Contentsquare",
    category: "analytics",
    signals: [{ script: /^https?:\/\/t\.contentsquare\.net\/uxa\/[\w-]+\.js(?:[?#]|$)/ }],
  },
  {
    id: "klaviyo",
    name: "Klaviyo",
    category: "analytics",
    signals: [
      {
        script: /^https?:\/\/static\.klaviyo\.com\/onsite\/js\/(?:[\w-]+\/)?klaviyo\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "line-tag",
    name: "LINE Tag",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/d\.line-scdn\.net\/n\/line_tag\/public\/release\/v\d+\/lt\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "smartnews-pixel",
    name: "SmartNews Pixel",
    category: "analytics",
    signals: [{ script: /^https?:\/\/cdn\.smartnews-ads\.com\/i\/pixel\.js(?:[?#]|$)/ }],
  },
  {
    id: "snap-pixel",
    name: "Snap Pixel",
    category: "analytics",
    signals: [{ script: /^https?:\/\/sc-static\.net\/scevent\.min\.js(?:[?#]|$)/ }],
  },
  {
    id: "pinterest-tag",
    name: "Pinterest Tag",
    category: "analytics",
    signals: [{ script: /^https?:\/\/s\.pinimg\.com\/ct\/core\.js(?:[?#]|$)/ }],
  },
  {
    id: "google-tag-manager",
    name: "Google Tag Manager",
    category: "analytics",
    signals: [
      { when: () => hasGoogleTag(/^GTM-/), label: "GTM- container in google_tag_manager" },
      { script: /googletagmanager\.com\/gtm\.js/ },
    ],
  },
  {
    id: "google-ads",
    name: "Google Ads",
    category: "analytics",
    signals: [
      { when: () => hasGoogleTag(/^AW-\d+$/), label: "AW- tag in google_tag_manager" },
      { when: () => hasGtagConfig(/^AW-\d+$/), label: "gtag config for an AW- tag" },
      {
        script: /^https?:\/\/www\.googletagmanager\.com\/gtag\/js\?(?:[^#]*&)?id=AW-\d+(?:[&#]|$)/,
      },
      {
        script:
          /^https?:\/\/www\.googleadservices\.com\/pagead\/conversion(?:_async)?\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "google-analytics",
    name: "Google Analytics",
    category: "analytics",
    signals: [
      {
        when: () => hasGoogleTag(/^G-/),
        label: "G- measurement ID in google_tag_manager",
        mode: "GA4",
      },
      {
        when: () => hasGtagConfig(/^G-/),
        label: "gtag config for a G- measurement ID",
        mode: "GA4",
      },
      {
        when: () => hasGtagConfig(/^UA-/),
        label: "gtag config for a UA- property",
        mode: "Universal Analytics",
      },
      { script: /\/gtag\/js\?(?:[^#]*&)?id=G-/, mode: "GA4" },
      { script: /google-analytics\.com\/(?:analytics|ga|urchin)\.js/, mode: "Universal Analytics" },
      {
        when: () =>
          hasRequest(
            (url) => googleAnalyticsHost.test(url.hostname) && url.pathname === "/g/collect",
          ),
        label: "GA4 hit (google-analytics.com/g/collect)",
        mode: "GA4",
      },
      { global: "gaGlobal" },
      {
        when: () => /(?:^|;\s*)_ga_[A-Z0-9]{6,}=/.test(readCookies()),
        label: "_ga_ cookie of a GA4 property",
        likely: true,
        mode: "GA4",
      },
      { script: /googletagmanager\.com\/gtag\/js(?:$|[?#](?![^#]*\bid=))/, likely: true },
    ],
  },
  {
    id: "segment",
    name: "Segment",
    category: "analytics",
    signals: [
      { script: /cdn\.segment\.(?:com|io)\/analytics\.js/ },
      { script: /^https?:\/\/cdn\.segment\.com\/analytics-next\/bundles\/[\w.-]+\.js(?:[?#]|$)/ },
      {
        script:
          /^https?:\/\/cdn\.segment\.com\/next-integrations\/integrations\/[\w-]+\/\d+\.\d+\.\d+\/[\w-]+\.dynamic\.js(?:\.gz)?(?:[?#]|$)/,
      },
    ],
    version: [
      {
        label: "window.analytics.VERSION",
        read: () => {
          const analytics = readProp(win, "analytics");
          return typeof analytics?.track === "function" ? analytics.VERSION : null;
        },
      },
    ],
  },
  {
    id: "posthog",
    name: "PostHog",
    category: "analytics",
    signals: [{ global: "__PosthogExtensions__" }, { global: "posthog.__loaded" }],
    version: [{ global: "posthog.version" }, { script: /posthog\.com\/static\/(\d+\.\d+\.\d+)\// }],
  },
  {
    id: "mixpanel",
    name: "Mixpanel",
    category: "analytics",
    signals: [{ global: "mixpanel.__loaded" }],
    version: [{ script: /cdn\.mxpnl\.com\/libs\/mixpanel-(\d+\.\d+\.\d+)/ }],
  },
  {
    id: "amplitude",
    name: "Amplitude",
    category: "analytics",
    signals: [
      { global: "amplitude.track" },
      { global: "amplitude.getInstance" },
      { script: /cdn\.amplitude\.com\// },
    ],
  },
  {
    id: "heap",
    name: "Heap",
    category: "analytics",
    signals: [{ global: "heap.track" }, { script: /heap-api\.com\/|heapanalytics\.com\// }],
    version: [
      { global: "heap.version.heapJsVersion" },
      { script: /heapjs-static\/(\d+\.\d+\.\d+)\// },
    ],
  },
  {
    id: "plausible",
    name: "Plausible",
    category: "analytics",
    signals: [
      { when: () => typeof win.plausible === "function", label: "window.plausible function" },
      { script: /plausible\.io\/js\// },
    ],
  },
  {
    id: "fathom",
    name: "Fathom",
    category: "analytics",
    signals: [{ global: "fathom.trackPageview" }, { script: /cdn\.usefathom\.com\// }],
  },
  {
    id: "umami",
    name: "Umami",
    category: "analytics",
    signals: [{ global: "umami.track" }, { selector: "script[data-website-id][src*='umami']" }],
  },
  {
    id: "simple-analytics",
    name: "Simple Analytics",
    category: "analytics",
    signals: [{ global: "sa_loaded" }, { script: /simpleanalyticscdn\.com\// }],
  },
  {
    id: "matomo",
    name: "Matomo",
    category: "analytics",
    signals: [
      { global: "Matomo.getTracker" },
      { global: "Piwik.getTracker" },
      { script: /\/(?:matomo|piwik)\.js|cdn\.matomo\.cloud\// },
    ],
  },
  {
    id: "vercel-analytics",
    name: "Vercel Analytics",
    category: "analytics",
    signals: [{ global: "vaq" }, { script: /\/_vercel\/insights\/script\.js/ }],
    version: [{ selector: "script[data-sdkn^='@vercel/analytics']", attribute: "data-sdkv" }],
  },
  {
    id: "vercel-speed-insights",
    name: "Vercel Speed Insights",
    category: "analytics",
    signals: [{ script: /\/_vercel\/speed-insights\/script\.js/ }],
    version: [{ selector: "script[data-sdkn^='@vercel/speed-insights']", attribute: "data-sdkv" }],
  },
  {
    id: "cloudflare-web-analytics",
    name: "Cloudflare Web Analytics",
    category: "analytics",
    signals: [{ global: "__cfBeacon" }, { script: /static\.cloudflareinsights\.com\/beacon/ }],
  },
  {
    id: "clarity",
    name: "Microsoft Clarity",
    category: "analytics",
    signals: [
      { script: /clarity\.ms\/tag\/(?!uet\/)/ },
      {
        when: () => typeof win.clarity === "function",
        label: "window.clarity function",
        likely: true,
      },
    ],
    version: [{ script: /clarity\.ms\/(?:s\/)?([\d.]+)(?:-\w+)?\/clarity\.js/ }],
  },
  {
    id: "hotjar",
    name: "Hotjar",
    category: "analytics",
    signals: [{ global: "_hjSettings" }, { script: /static\.hotjar\.com\// }],
  },
  {
    id: "fullstory",
    name: "FullStory",
    category: "analytics",
    signals: [{ global: "FS.getCurrentSession" }, { script: /fullstory\.com\/s\/fs\.js/ }],
  },
  {
    id: "logrocket",
    name: "LogRocket",
    category: "analytics",
    signals: [
      { global: "LogRocket.track" },
      {
        script:
          /^https?:\/\/cdn\.(?:logrocket\.(?:com|io)|lr-ingest\.(?:io|com)|(?:lr-in|lr-in-prod|ingest-lr|lr-intake|intake-lr|logr-ingest|lrkt-in|lgrckt-in|logr-in)\.com)\//,
      },
    ],
  },
  {
    id: "yandex-metrica",
    name: "Yandex Metrica",
    category: "analytics",
    signals: [{ global: "Ya.Metrika2" }, { script: /mc\.yandex\.(?:ru|com)\/metrika\// }],
  },
  {
    id: "meta-pixel",
    name: "Meta Pixel",
    category: "analytics",
    signals: [{ script: /connect\.facebook\.net\/.+\/fbevents\.js/ }],
    version: [{ global: "fbq.version" }],
  },
  {
    id: "linkedin-insight",
    name: "LinkedIn Insight Tag",
    category: "analytics",
    signals: [
      { global: "_linkedin_partner_id" },
      { script: /snap\.licdn\.com\/li\.lms-analytics\// },
    ],
  },
  {
    id: "tiktok-pixel",
    name: "TikTok Pixel",
    category: "analytics",
    signals: [{ global: "TiktokAnalyticsObject" }, { script: /analytics\.tiktok\.com\// }],
  },
  {
    id: "x-pixel",
    name: "X Pixel",
    category: "analytics",
    signals: [{ global: "twq.exe" }, { script: /static\.ads-twitter\.com\/uwt\.js/ }],
  },
  {
    id: "reddit-pixel",
    name: "Reddit Pixel",
    category: "analytics",
    signals: [{ global: "rdt.sendEvent" }, { script: /redditstatic\.com\/ads\/pixel\.js/ }],
  },
  {
    id: "microsoft-uet",
    name: "Microsoft UET",
    category: "analytics",
    signals: [{ global: "UET" }, { script: /bat\.bing\.com\/bat\.js/ }],
  },
  {
    id: "openai-ads-pixel",
    name: "OpenAI Ads Pixel",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/bzrcdn\.openai\.com\/sdk\/oaiq(?:\.min)?\.js(?:[?#]|$)/ },
      {
        when: hasOpenAiPixel,
        label: "window.oaiq API",
      },
    ],
    version: [
      {
        label: "window.oaiq.version",
        read: () => (hasOpenAiPixel() ? versionString(readProp(win, "oaiq.version")) : undefined),
      },
    ],
  },
  {
    id: "stackadapt",
    name: "StackAdapt Pixel",
    category: "analytics",
    signals: [{ script: /^https?:\/\/tags\.srv\.stackadapt\.com\/events\.js(?:[?#]|$)/ }],
  },
  {
    id: "adroll",
    name: "AdRoll",
    category: "analytics",
    signals: [
      { script: /^https?:\/\/s\.adroll\.com\/j\/(?:\w+\/)?roundtrip\.js(?:[?#]|$)/ },
      { global: "__adroll_loaded" },
    ],
  },
  {
    id: "mntn",
    name: "MNTN Pixel",
    category: "analytics",
    signals: [{ script: /^https?:\/\/dx\.mountain\.com\/spx(?:[?#]|$)/ }],
  },
  {
    id: "marketo-measure",
    name: "Marketo Measure",
    category: "analytics",
    signals: [{ script: /^https?:\/\/cdn\.bizible\.com\/scripts\/bizible\.js(?:[?#]|$)/ }],
  },
  {
    id: "clearbit",
    name: "Clearbit",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:x\.clearbitjs\.com|tag\.clearbitscripts\.com)\/v\d+\/pk_[\da-f]+\/[\w-]+(?:\.min)?\.js(?:[?#]|$)/,
      },
      {
        script: /^https?:\/\/marketo\.clearbit\.com\/assets\/v\d+\/marketo\/forms\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "clay",
    name: "Clay Web Intent",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/(?:static\.claydar\.com\/init\.v\d+\.js|cdn\.claydar\.com\/releases\/[\w.-]+\/radar(?:\.min)?\.js)(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "vector",
    name: "Vector",
    category: "analytics",
    signals: [{ script: /^https?:\/\/cdn\.vector\.co\/pixel\.js(?:[?#]|$)/ }],
  },
  {
    id: "common-room",
    name: "Common Room",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/cdn\.cr-(?:relay|proxy)\.com\/v\d+\/site\/[\da-f-]{36}\/signals\.js(?:[?#]|$)/,
      },
    ],
  },
  {
    id: "vwo",
    name: "VWO",
    category: "analytics",
    signals: [
      {
        script:
          /^https?:\/\/dev\.visualwebsiteoptimizer\.com\/(?:j\.php|(?:tag|lib)\/\w+\.js|dcdn\/settings\.js)(?:[?#]|$)/,
      },
      {
        when: () => hasMethods(win._vwo_code, "load", "finish", "finished"),
        label: "VWO SmartCode (window._vwo_code)",
      },
    ],
  },
  {
    id: "intellimize",
    name: "Webflow Optimize",
    category: "analytics",
    signals: [{ script: /^https?:\/\/cdn\.intellimize\.co\/snippet\/\d+\.js(?:[?#]|$)/ }],
  },
  {
    id: "hubspot",
    name: "HubSpot",
    category: "analytics",
    signals: [
      { when: () => Array.isArray(win._hsq), label: "window._hsq queue" },
      { script: /\/\/js(?:-\w+)?\.hs-(?:scripts|analytics)\.(?:com|net)\// },
    ],
  },
  {
    id: "rudderstack",
    name: "RudderStack",
    category: "analytics",
    signals: [{ global: "rudderanalytics.track" }, { script: /cdn\.rudderlabs\.com\// }],
  },
];
