import { expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { otherDefinitions } from "./other";

it.each([
  ["ketch", "https://cdn.ketchjs.com/ketchtag/stable/v2.12/ketch-sdk.js"],
  ["gladly-chat", "https://cdn.gladly.com/assets/chat-sdk/apiBootstrap~dd8ca19bb0e15a79.js"],
  ["intercom", "https://widget.intercom.io/widget/?app_id=a1b2c3"],
  ["qualified", "https://js.qualified.com/qualified.js"],
  ["transcend", "https://transcend-cdn.com/cm/fe6177ee-94de-4e0a-b90f-80a3fb5f748c/airgap.js"],
  ["cookiehub", "https://cdn.cookiehub.eu/c2/9f681576.js"],
  ["cookiebot", "https://consent.cookiebot.com/uc.js"],
  ["cookieyes", "https://cdn-cookieyes.com/client_data/96980f76df67ad5235fc3f0d/banner.js"],
  ["osano", "https://cmp.osano.com/account/738deb1e-f024-459e-ae0a-2e6a0d461ea8/osano.js"],
  ["termly", "https://app.termly.io/resource-blocker/3ca8dfce-d291-4de9-b87d-166df7cf5b5a"],
  ["trustarc", "https://consent.trustarc.com/asset/notice.js/v/625134d"],
  ["hcaptcha", "https://js.hcaptcha.com/1/api.js?render=explicit"],
  ["hcaptcha", "https://hcaptcha.com/1/api.js"],
  ["hcaptcha", "https://js.hcaptcha.com/1/secure-api.js"],
  ["hcaptcha", "https://cn1.hcaptcha.com/1/api.js"],
  ["hcaptcha", "https://js.hcaptcha.com/1/503f4f7641b914c6257bae6bf1768fff4e5b999b/secure-api.js"],
  ["sift", "https://cdn.sift.com/s.js"],
  ["sift", "https://cdn.sift.com/js/s-117.js"],
  ["sift", "https://cdn.siftscience.com/s.js"],
  ["datadog-rum", "https://www.datadoghq-browser-agent.com/us1/v5/datadog-rum.js"],
  ["new-relic-browser", "https://js-agent.newrelic.com/nr-rum-1.324.1.min.js"],
  [
    "dynatrace-rum",
    "https://js-cdn.dynatrace.com/jstag/16362cc0dec/bf15698iev/10ad61344e68aed_complete.js",
  ],
])("reports %s from its hosted agent", (id, url) => {
  const script = document.createElement("script");
  script.src = url;
  document.head.append(script);
  expect(runAll(otherDefinitions).libraries.get(id)?.confidence).toBe("certain");

  script.src = `https://example.test/vendor/${url.slice("https://".length)}`;
  expect(runAll(otherDefinitions).has(id)).toBe(false);
});

it("requires both Dynatrace runtime and script evidence for a self-hosted agent", () => {
  document.head.innerHTML = '<script src="/ruxitagentjs_ICA15789N_10349261020121938.js"></script>';
  expect(runAll(otherDefinitions).has("dynatrace-rum")).toBe(false);

  vi.stubGlobal("dynatrace", { sendBizEvent: () => {} });
  expect(runAll(otherDefinitions).libraries.get("dynatrace-rum")?.confidence).toBe("certain");
});

it("finds OneTrust from the runtime when its script is self-hosted", () => {
  vi.stubGlobal("OneTrust", {});
  expect(runAll(otherDefinitions).has("onetrust")).toBe(false);

  vi.stubGlobal("OneTrust", { GetDomainData: () => {}, OnConsentChanged: () => {} });
  expect(runAll(otherDefinitions).libraries.get("onetrust")?.confidence).toBe("certain");
});

it("finds New Relic from its loader runtime", () => {
  vi.stubGlobal("newrelic", { addPageAction: () => {} });
  expect(runAll(otherDefinitions).has("new-relic-browser")).toBe(false);

  vi.stubGlobal("NREUM", { init: {} });
  expect(runAll(otherDefinitions).libraries.get("new-relic-browser")?.confidence).toBe("certain");
});

it("requires the Honeybadger browser API", () => {
  vi.stubGlobal("Honeybadger", { notify: () => {} });
  expect(runAll(otherDefinitions).has("honeybadger")).toBe(false);

  vi.stubGlobal("Honeybadger", {
    configure: () => {},
    notify: () => {},
    addBreadcrumb: () => {},
    setContext: () => {},
  });
  expect(runAll(otherDefinitions).libraries.get("honeybadger")?.confidence).toBe("certain");
});

it("identifies self-hosted Transcend from the airgap consent API", () => {
  vi.stubGlobal("airgap", { getPurposes: () => {} });
  expect(runAll(otherDefinitions).has("transcend")).toBe(false);

  vi.stubGlobal("airgap", {
    getPurposes: () => {},
    getRequestPurposes: () => {},
    getCookiePurposes: () => {},
  });
  expect(runAll(otherDefinitions).libraries.get("transcend")?.confidence).toBe("certain");
});

it("tells the hCaptcha API from a bare hcaptcha global", () => {
  vi.stubGlobal("hcaptcha", { render: () => {}, execute: () => {}, getResponse: () => {} });
  expect(runAll(otherDefinitions).has("hcaptcha")).toBe(false);

  vi.stubGlobal("hcaptcha", {
    render: () => {},
    execute: () => {},
    getResponse: () => {},
    getRespKey: () => {},
  });
  expect(runAll(otherDefinitions).libraries.get("hcaptcha")?.confidence).toBe("certain");
});

it("finds Sift from the marker its beacon sets, not from the snippet queue", () => {
  vi.stubGlobal("_sift", []);
  expect(runAll(otherDefinitions).has("sift")).toBe(false);

  vi.stubGlobal("Sift", class {});
  expect(runAll(otherDefinitions).has("sift")).toBe(false);

  vi.stubGlobal("Sift", "Sift");
  expect(runAll(otherDefinitions).libraries.get("sift")?.confidence).toBe("certain");
});
