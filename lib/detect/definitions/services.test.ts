import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { serviceDefinitions } from "./services";

const services = () => runAll(serviceDefinitions).libraries;

describe("service SDKs", () => {
  it.each([
    ["recaptcha", "www.google.com/recaptcha/api.js"],
    ["recaptcha", "www.recaptcha.net/recaptcha/enterprise.js"],
    ["cloudflare-turnstile", "challenges.cloudflare.com/turnstile/v0/api.js"],
    ["google-adsense", "pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"],
    ["funding-choices", "fundingchoicesmessages.google.com/f/private-token"],
    ["funding-choices", "fundingchoicesmessages.google.com/i/987654321"],
    ["criteo", "static.criteo.net/js/ld/ld.js"],
    ["taboola", "cdn.taboola.com/libtrc/private-token/loader.js"],
    ["taboola", "cdn.taboola.com/libtrc/unip/987654321/tfa.js"],
    ["outbrain", "widgets.outbrain.com/outbrain.js"],
    ["usercentrics", "web.cmp.usercentrics.eu/ui/loader.js"],
    ["usercentrics", "app.usercentrics.eu/latest/bundle.js"],
    ["usercentrics", "app.usercentrics.eu/browser-ui/3.116.0/index.module.js"],
    ["usercentrics", "app.usercentrics.eu/browser-ui/latest/loader.js"],
    ["iubenda", "cdn.iubenda.com/cs/iubenda_cs.js"],
    ["didomi", "sdk.privacy-center.org/private-token/loader.js"],
    ["axeptio", "static.axept.io/sdk.js"],
    ["klaro", "cdn.kiprotect.com/klaro/latest/klaro.js"],
    ["cookiefirst", "consent.cookiefirst.com/sites/private-token/banner.js"],
    ["crazy-egg", "script.crazyegg.com/pages/scripts/987654321/0001.js"],
    ["mouseflow", "cdn.mouseflow.com/projects/98765432-1234-1234-1234-123456789abc.js"],
    ["lucky-orange", "tools.luckyorange.com/core/lo.js"],
    ["smartlook", "web-sdk.smartlook.com/recorder.js"],
    ["statcounter", "secure.statcounter.com/counter/counter.js"],
    ["treasure-data", "cdn.treasuredata.com/sdk/3.0/td.min.js"],
    ["karte", "cdn-edge.karte.io/private-token/edge.js"],
    ["ab-tasty", "try.abtasty.com/9876543210abcdef9876543210abcdef.js"],
    ["kameleoon", "private-token.kameleoon.eu/kameleoon.js"],
    ["launchdarkly", "app.launchdarkly.com/snippets/ldclient.min.js"],
    ["pendo", "cdn.pendo.io/agent/static/private-token/pendo.js"],
    ["braze", "js.appboycdn.com/web-sdk/5.2.0/braze.min.js"],
    ["onesignal", "cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"],
    ["bugsnag", "d2wy8f7a9ursnm.cloudfront.net/v7/bugsnag.min.js"],
    ["application-insights", "js.monitor.azure.com/scripts/b/ai.3.gbl.min.js"],
    ["zendesk", "static.zdassets.com/ekr/snippet.js"],
    ["tawk-to", "embed.tawk.to/private-token/default"],
    ["crisp", "client.crisp.chat/l.js"],
    ["livechat", "cdn.livechatinc.com/tracking.js"],
    ["tidio", "code.tidio.co/9876543210abcdef9876543210abcdef.js"],
    ["jivochat", "code.jivosite.com/widget/private-token"],
    ["drift", "js.driftt.com/include/987654321/private-token.js"],
    ["google-identity-services", "accounts.google.com/gsi/client"],
    ["facebook-sdk", "connect.facebook.net/en_US/sdk.js"],
    ["stripe-js", "js.stripe.com/v3/"],
    ["stripe-js", "js.stripe.com/clover/stripe.js"],
    ["paypal-sdk", "www.paypal.com/sdk/js"],
  ])("identifies %s from %s without disclosing IDs", (id, path) => {
    document.head.innerHTML = `<script src="https://${path}?key=secret#token"></script>`;
    const findings = services();
    expect([...findings.keys()]).toEqual([id]);
    const finding = findings.get(id);
    expect(finding).toMatchObject({ confidence: "certain" });
    expect(JSON.stringify(finding)).not.toMatch(/private-token|98765432|secret|#token/);
    document.head.innerHTML = `<script src="https://unrelated.example/${path}"></script>`;
    expect(services().size).toBe(0);
  });

  it.each([
    ["adobe-target", "adobe", { target: { VERSION: "2.10.2" } }, "2.10.2"],
    ["algolia", "algoliasearch", Object.assign(vi.fn(), { version: "4.23.1" }), "4.23.1"],
    ["clerk", "Clerk", { openSignIn: vi.fn(), openSignUp: vi.fn(), version: "5.0.0" }, "5.0.0"],
    [
      "prebid",
      "pbjs",
      { requestBids: vi.fn(), addAdUnits: vi.fn(), version: "v11.48.0" },
      "11.48.0",
    ],
  ] as const)("reads the %s version from %s", (id, name, sdk, version) => {
    vi.stubGlobal(name, sdk);
    expect(services().get(id)).toMatchObject({ version, confidence: "certain" });
  });

  it("uses the SDK registered by a custom Prebid build without naming its customer", () => {
    vi.stubGlobal("_pbjsGlobals", ["custom_auction"]);
    vi.stubGlobal("custom_auction", {
      requestBids: vi.fn(),
      addAdUnits: vi.fn(),
      version: "9.2.0",
    });
    const finding = services().get("prebid");
    expect(finding?.version).toBe("9.2.0");
    expect(JSON.stringify(finding)).not.toContain("custom_auction");
  });

  it("checks for the Elastic APM API without invoking it", () => {
    const captureError = vi.fn();
    vi.stubGlobal("elasticApm", { init: vi.fn(), startTransaction: vi.fn(), captureError });
    expect(services().get("elastic-apm")?.confidence).toBe("certain");
    expect(captureError).not.toHaveBeenCalled();
  });

  it("does not attribute a compatible grecaptcha shim to Google", () => {
    vi.stubGlobal("grecaptcha", { render: vi.fn(), execute: vi.fn() });
    vi.stubGlobal("turnstile", { render: vi.fn(), getResponse: vi.fn(), remove: vi.fn() });
    expect([...services().keys()]).toEqual(["cloudflare-turnstile"]);
  });

  it("does not count product settings, queues, DOM globals or lookalike URLs", () => {
    vi.stubGlobal("Clerk", { version: "2.0.0" });
    vi.stubGlobal("pbjs", { que: [], version: "unknown" });
    vi.stubGlobal("_taboola", []);
    vi.stubGlobal("OneSignal", []);
    vi.stubGlobal("paypal", { clientId: "secret" });
    vi.stubGlobal("elasticApm", { init: true });
    vi.stubGlobal("drift", document.createElement("div"));
    document.head.innerHTML = [
      "js.stripe.com.example/v3/",
      "www.google.com/recaptcha/api.js.map",
      "accounts.google.com/o/oauth2/auth",
      "www.paypal.com/sdk/js-example",
      "connect.facebook.net/en_US/fbevents.js",
      "challenges.cloudflare.com/cdn-cgi/challenge-platform/scripts/jsd/main.js",
      "securepubads.g.doubleclick.net/tag/js/gpt.js",
      "example.org/?redirect=https://static.zdassets.com/ekr/snippet.js",
    ]
      .map((path) => `<script src="https://${path}"></script>`)
      .join("");
    expect(services().size).toBe(0);
  });
});
