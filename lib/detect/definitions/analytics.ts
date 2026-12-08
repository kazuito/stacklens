import type { Definition } from "../definition";
import { readProp, win } from "../page";

/** gtag.js and gtm.js both register their tag ids (`G-…`, `GTM-…`, `AW-…`) on `google_tag_manager` */
function hasGoogleTag(prefix: string): boolean {
  const tags = readProp(win, "google_tag_manager");
  return (
    !!tags && typeof tags === "object" && Object.keys(tags).some((id) => id.startsWith(prefix))
  );
}

export const analyticsDefinitions: Definition[] = [
  {
    id: "google-tag-manager",
    name: "Google Tag Manager",
    category: "analytics",
    signals: [{ when: () => hasGoogleTag("GTM-") }, { script: /googletagmanager\.com\/gtm\.js/ }],
  },
  {
    id: "google-analytics",
    name: "Google Analytics",
    category: "analytics",
    signals: [
      { when: () => hasGoogleTag("G-"), mode: "GA4" },
      { script: /googletagmanager\.com\/gtag\/js\?id=G-/, mode: "GA4" },
      { script: /google-analytics\.com\/(?:analytics|ga|urchin)\.js/, mode: "Universal Analytics" },
      { global: "gaGlobal" },
    ],
  },
  {
    id: "segment",
    name: "Segment",
    category: "analytics",
    signals: [{ script: /cdn\.segment\.(?:com|io)\/analytics\.js/ }],
    version: [
      () => {
        const analytics = readProp(win, "analytics");
        return typeof analytics?.track === "function" ? analytics.VERSION : null;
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
      { when: () => typeof win.plausible === "function" },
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
      { when: () => typeof win.clarity === "function", likely: true },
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
      { script: /cdn\.(?:lr-ingest|logrocket)\.(?:com|io)\// },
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
    id: "hubspot",
    name: "HubSpot",
    category: "analytics",
    signals: [
      { when: () => Array.isArray(win._hsq) },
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
