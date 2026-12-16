import { expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { publishingDefinitions } from "./publishing";

const detect = (headers: Record<string, string> = {}) =>
  runAll(publishingDefinitions, { headers: new Headers(headers) });

it.each([
  ["blogger", "Blogger", undefined],
  ["joomla", "Joomla! - Open Source Content Management", undefined],
  ["typo3", "TYPO3 CMS 12.4.0", "12.4.0"],
  ["hugo", "Hugo 0.150.0", "0.150.0"],
  ["studio", "Studio.Design.HRC", undefined],
  ["ghost", "Ghost 5.99", "5.99"],
  ["jekyll", "Jekyll v4.4.1", "4.4.1"],
  ["gitbook", "GitBook 3.2.3", "3.2.3"],
  ["mkdocs", "mkdocs-1.6.1, mkdocs-material-9.5.50", "1.6.1"],
  ["eleventy", "Eleventy v3.1.2", "3.1.2"],
  ["eleventy", "Eleventy (Build Awesome) v4.0.0", "4.0.0"],
  ["hugo", "Hugo 0.152.0+extended", "0.152.0"],
  ["hugo", "Hugo 0.121.0-DEV", "0.121.0-DEV"],
  ["jekyll", "Jekyll v4.0.0.pre.alpha1", "4.0.0"],
  ["mintlify", "Mintlify", undefined],
  ["hexo", "Hexo 7.3.0", "7.3.0"],
  ["gridsome", "Gridsome v0.7.23", "0.7.23"],
  ["zola", "Zola", undefined],
  ["quarto", "quarto-1.6.39", "1.6.39"],
  ["rspress", "Rspress v2.0.0-beta.2", "2.0.0-beta.2"],
  ["pelican", "Pelican 4.10.2", "4.10.2"],
  ["prestashop", "PrestaShop", undefined],
  ["odoo", "Odoo", undefined],
  ["contao", "Contao Open Source CMS", undefined],
])("recognizes the %s generator and keeps its own version", (id, content, version) => {
  document.head.innerHTML = `<meta name="generator" content="Other 1.2.3"><meta name="generator" content="${content}">`;
  const result = detect();
  expect([...result.frameworks.keys()]).toEqual([id]);
  const finding = result.frameworks.get(id);
  expect(finding?.version).toBe(version);
  expect(finding?.evidence).toMatchObject([{ kind: "meta", name: "generator", content }]);
});

it.each([
  ["mintlify", "x-mintlify-client-version", "1.2.3"],
  ["jimdo", "x-jimdo-wid", "private"],
  ["bitrix", "x-powered-cms", "Bitrix Site Manager details"],
  ["craft-cms", "x-powered-by", "Craft CMS, PHP"],
  ["shopware", "sw-version-id", "private"],
  ["shopware", "sw-language-id", "private"],
  ["statamic", "x-powered-by", "Statamic"],
  ["bubble", "x-bubble-perf", "private"],
])(
  "recognizes %s headers without disclosing identifiers or treating a service's version as the site version",
  (id, name, value) => {
    const finding = detect({ [name]: value }).frameworks.get(id);
    expect(finding).toMatchObject({ role: "meta", evidence: [{ kind: "header", name }] });
    expect(finding?.version).toBeUndefined();
    expect(JSON.stringify(finding)).not.toMatch(/private|details|PHP|1\.2\.3/);
  },
);

it.each([
  ["magento", '<script type="text/x-magento-init"></script>'],
  ["tilda", '<div class="t-records" data-tilda-project-id="123"></div>'],
  ["sphinx", '<div class="sphinxsidebar"><div class="sphinxsidebarwrapper"></div></div>'],
  ["sphinx", '<script src="../_static/documentation_options.js?v=1"></script>'],
  ["bigcommerce", '<meta name="platform" content="bigcommerce.stencil">'],
  [
    "duda",
    '<div id="dm"><div class="dmBody"></div></div><script src="https://static.cdn-website.com/mnlt/production/1/app.js"></script>',
  ],
  [
    "duda",
    '<div id="dm"><div class="dmBody"></div></div><script src="https://dd-cdn.multiscreensite.com/app.js"></script>',
  ],
])("recognizes %s markup", (id, markup) => {
  document.body.innerHTML = markup;
  expect(detect().frameworks.get(id)?.role).toBe("meta");
});

it("recognizes Sphinx from the content root on the html element", () => {
  document.documentElement.setAttribute("data-content_root", "./");
  expect(detect().has("sphinx")).toBe(true);
  document.documentElement.removeAttribute("data-content_root");
});

it("recognizes Magento theme assets without naming the theme", () => {
  document.head.innerHTML =
    '<script src="/static/version1700000000/frontend/Private/theme/en_US/app.js"></script>';
  const finding = detect().frameworks.get("magento");
  expect(finding?.confidence).toBe("certain");
  expect(JSON.stringify(finding)).not.toContain("Private");
});

it("recognizes a Shopware storefront but not a shop that only uses the name", () => {
  document.head.innerHTML = '<meta name="application-name" content="Shopware">';
  vi.stubGlobal("PluginManager", { register: vi.fn(), getPluginInstances: vi.fn() });
  expect(detect().has("shopware")).toBe(false);
  vi.stubGlobal("salesChannelId", "private");
  expect(detect().has("shopware")).toBe(true);
});

it("leaves Zensical's Material helpers to its own generator", () => {
  document.head.innerHTML = '<meta name="generator" content="zensical-0.0.67">';
  for (const key of ["__md_get", "__md_set", "__md_hash"]) vi.stubGlobal(key, vi.fn());
  expect(detect().has("mkdocs")).toBe(false);
});

it("detects Docsify and Weebly globals", () => {
  vi.stubGlobal("Docsify", { version: "4.13.1" });
  vi.stubGlobal("_W", { configDomain: "www.weebly.com" });
  const result = detect();
  expect(result.frameworks.get("docsify")?.version).toBe("4.13.1");
  expect(result.has("weebly")).toBe(true);
});

it("does not attribute an Ecwid integration or Builder.io component to the whole page", () => {
  document.body.innerHTML =
    '<div class="builder-content" data-builder-content-id="private"></div><script src="https://app.ecwid.com/script.js?private"></script>';
  const result = detect();
  expect(result.frameworks.size).toBe(0);
  expect([...result.libraries.keys()]).toEqual(["ecwid", "builder-io"]);
  expect(JSON.stringify([...result.libraries.values()])).not.toContain("private");
});

it("rejects similar generators, headers, domains and scripts in queries", () => {
  document.head.innerHTML = `
    <meta name="generator" content="HugoPress">
    <meta name="generator" content="Hugo.js 1.0">
    <meta name="generator" content="Ghostwriter">
    <meta name="generator" content="Studio.Design.Test">
    <meta name="generator" content="jekyll-theme">
    <script src="https://app.ecwid.com.example.org/script.js"></script>
    <script src="/redirect?path=/bitrix/js/main/core/file.js"></script>
    <script src="https://static.tildacdn.com.example.net/js/tilda-scripts-3.0.min.js"></script>`;
  vi.stubGlobal("_W", { configDomain: "weebly.com.example.net" });
  vi.stubGlobal("DOCUMENTATION_OPTIONS", { VERSION: "3.4.5" });
  vi.stubGlobal("Docsify", { version: "4.1.1 private" });
  const result = detect({ "x-powered-by": "NotStatamic, Craft CMSPlus" });
  expect(result.frameworks.size + result.libraries.size).toBe(0);
});

it("keeps site-specific paths out of Duda and BigCommerce evidence", () => {
  vi.stubGlobal("SystemID", "DIRECT");
  document.head.innerHTML = `
    <script src="https://dd-cdn.multiscreensite.com/private/script.js"></script>
    <script src="https://cdn11.bigcommerce.com/s-private/stencil/theme/bundle.js"></script>`;
  const result = detect();
  expect([...result.frameworks.keys()]).toEqual(["duda", "bigcommerce"]);
  expect(JSON.stringify([...result.frameworks.values()])).not.toContain("private");
});

it("does not treat MkDocs Material's version as the underlying framework's version", () => {
  document.head.innerHTML = '<meta name="generator" content="mkdocs-material-9.5.50">';
  expect(detect().has("mkdocs")).toBe(false);
  vi.stubGlobal("__md_get", vi.fn());
  vi.stubGlobal("__md_set", vi.fn());
  vi.stubGlobal("__md_hash", vi.fn());
  const result = detect().frameworks.get("mkdocs");
  expect(result?.modes).toEqual(["Material"]);
  expect(result?.version).toBeUndefined();
});
